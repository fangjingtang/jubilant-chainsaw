#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PDF内容精简工具
功能：删除PDF中不需要的页面，保留关键信息
作者：方景堂
学号：2023210588
"""

import os
import sys
import argparse

def extract_pages(input_path, output_path, keep_pages=None, remove_pages=None):
    """
    提取或删除PDF中的特定页面
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
        keep_pages (list): 要保留的页面列表，如[1,2,3,10-20]
        remove_pages (list): 要删除的页面列表，如[40-92]
    
    Returns:
        dict: 处理结果
    """
    try:
        from pypdf import PdfReader, PdfWriter
        
        reader = PdfReader(input_path)
        writer = PdfWriter()
        
        total_pages = len(reader.pages)
        print(f"PDF总页数: {total_pages}")
        
        # 解析页面范围
        def parse_page_range(page_str):
            """解析页面范围字符串，如'1-10'或'5'"""
            pages = set()
            if '-' in page_str:
                start, end = map(int, page_str.split('-'))
                pages.update(range(start, end + 1))
            else:
                pages.add(int(page_str))
            return pages
        
        # 计算要保留的页面
        pages_to_keep = set(range(1, total_pages + 1))
        
        if remove_pages:
            remove_set = set()
            for page_str in remove_pages:
                remove_set.update(parse_page_range(page_str))
            pages_to_keep -= remove_set
            print(f"删除页面: {sorted(remove_set)}")
        
        if keep_pages:
            keep_set = set()
            for page_str in keep_pages:
                keep_set.update(parse_page_range(page_str))
            pages_to_keep = keep_set
            print(f"保留页面: {sorted(keep_set)}")
        
        print(f"最终保留页面: {sorted(pages_to_keep)}")
        
        # 添加保留的页面
        for page_num in sorted(pages_to_keep):
            if 1 <= page_num <= total_pages:
                writer.add_page(reader.pages[page_num - 1])
        
        # 写入输出文件
        with open(output_path, "wb") as f:
            writer.write(f)
        
        # 获取文件大小
        original_size = os.path.getsize(input_path) / 1024
        new_size = os.path.getsize(output_path) / 1024
        
        return {
            "success": True,
            "total_pages": total_pages,
            "kept_pages": len(pages_to_keep),
            "removed_pages": total_pages - len(pages_to_keep),
            "original_size": original_size,
            "new_size": new_size,
            "compression_ratio": (1 - new_size/original_size) * 100
        }
        
    except ImportError:
        return {"success": False, "error": "pypdf未安装，请运行: pip install pypdf"}
    except Exception as e:
        return {"success": False, "error": str(e)}


def smart_simplify(input_path, output_path, remove_ranges=None):
    """
    智能精简PDF内容
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
        remove_ranges (list): 要删除的页面范围列表
    
    Returns:
        dict: 处理结果
    """
    print("="*60)
    print("PDF智能精简工具")
    print("="*60)
    
    if remove_ranges is None:
        # 默认删除40-92页（冗余内容）
        remove_ranges = ['40-92']
    
    print(f"输入文件: {input_path}")
    print(f"输出文件: {output_path}")
    print(f"删除页面范围: {remove_ranges}")
    
    result = extract_pages(input_path, output_path, remove_pages=remove_ranges)
    
    if result["success"]:
        print("\n" + "="*60)
        print("处理完成!")
        print("="*60)
        print(f"原始页数: {result['total_pages']}")
        print(f"保留页数: {result['kept_pages']}")
        print(f"删除页数: {result['removed_pages']}")
        print(f"原始大小: {result['original_size']:.2f} KB ({result['original_size']/1024:.2f} MB)")
        print(f"新文件大小: {result['new_size']:.2f} KB ({result['new_size']/1024:.2f} MB)")
        print(f"压缩率: {result['compression_ratio']:.1f}%")
    else:
        print(f"\n处理失败: {result['error']}")
    
    return result


def interactive_mode(input_path, output_path):
    """
    交互式模式，让用户选择要保留或删除的页面
    """
    try:
        from pypdf import PdfReader
        
        reader = PdfReader(input_path)
        total_pages = len(reader.pages)
        
        print(f"\nPDF文件: {input_path}")
        print(f"总页数: {total_pages}")
        print("\n请选择操作模式:")
        print("1. 删除指定页面范围")
        print("2. 保留指定页面范围")
        print("3. 查看页面内容概览")
        print("4. 快速精简（删除40-92页冗余内容）")
        
        choice = input("\n请输入选项 (1-4): ").strip()
        
        if choice == '1':
            page_input = input("请输入要删除的页面范围（如: 40-92 或 1,5,10-20）: ").strip()
            remove_pages = page_input.replace(' ', '').split(',')
            result = extract_pages(input_path, output_path, remove_pages=remove_pages)
            
        elif choice == '2':
            page_input = input("请输入要保留的页面范围（如: 1-39 或 1,2,3,10-20）: ").strip()
            keep_pages = page_input.replace(' ', '').split(',')
            result = extract_pages(input_path, output_path, keep_pages=keep_pages)
            
        elif choice == '3':
            print("\n页面内容概览:")
            for i in range(min(10, total_pages)):
                page = reader.pages[i]
                text = page.extract_text()[:200] if page.extract_text() else "无法提取文本"
                print(f"第{i+1}页: {text[:100]}...")
            
            if total_pages > 10:
                print(f"... 还有 {total_pages - 10} 页")
            
            return {"success": True, "action": "preview"}
            
        elif choice == '4':
            result = smart_simplify(input_path, output_path, remove_ranges=['40-92'])
            
        else:
            print("无效选项")
            return {"success": False, "error": "无效选项"}
        
        if result["success"]:
            print(f"\n处理成功! 输出文件: {output_path}")
        
        return result
        
    except Exception as e:
        return {"success": False, "error": str(e)}


def main():
    """主函数"""
    parser = argparse.ArgumentParser(description='PDF内容精简工具')
    
    parser.add_argument('-i', '--input', help='输入PDF文件路径')
    parser.add_argument('-o', '--output', help='输出PDF文件路径')
    
    parser.add_argument('-k', '--keep', nargs='+', help='要保留的页面范围，如: 1-39 93-100')
    parser.add_argument('-r', '--remove', nargs='+', help='要删除的页面范围，如: 40-92')
    
    parser.add_argument('--interactive', action='store_true', help='交互式模式')
    parser.add_argument('--quick', action='store_true', help='快速精简（删除40-92页）')
    
    args = parser.parse_args()
    
    if args.input and args.output:
        if args.interactive:
            interactive_mode(args.input, args.output)
        elif args.quick:
            smart_simplify(args.input, args.output, remove_ranges=['40-92'])
        elif args.keep:
            result = extract_pages(args.input, args.output, keep_pages=args.keep)
            if result["success"]:
                print(f"\n处理成功! 输出文件: {args.output}")
        elif args.remove:
            result = extract_pages(args.input, args.output, remove_pages=args.remove)
            if result["success"]:
                print(f"\n处理成功! 输出文件: {args.output}")
        else:
            # 默认快速精简
            smart_simplify(args.input, args.output, remove_ranges=['40-92'])
    else:
        parser.print_help()
        print("\n示例:")
        print("  快速精简: python pdf_simplify.py -i input.pdf -o output.pdf --quick")
        print("  删除页面: python pdf_simplify.py -i input.pdf -o output.pdf -r 40-92")
        print("  保留页面: python pdf_simplify.py -i input.pdf -o output.pdf -k 1-39 93-100")
        print("  交互模式: python pdf_simplify.py -i input.pdf -o output.pdf --interactive")


if __name__ == "__main__":
    main()