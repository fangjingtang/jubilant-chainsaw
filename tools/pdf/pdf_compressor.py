#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PDF压缩优化工具
功能：压缩PDF文件大小，删除重复内容，优化图片质量
作者：方景堂
学号：2023210588
"""

import os
import sys
import argparse

def compress_pdf_pypdf(input_path, output_path, quality=80):
    """
    使用pypdf压缩PDF文件
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
        quality (int): 图片质量 (1-100)
    
    Returns:
        bool: 压缩是否成功
    """
    try:
        from pypdf import PdfWriter, PdfReader
        
        print(f"使用pypdf压缩PDF...")
        
        # 创建读取器和写入器
        reader = PdfReader(input_path)
        writer = PdfWriter(clone_from=input_path)
        
        # 压缩相同对象
        writer.compress_identical_objects(remove_identicals=True, remove_orphans=True)
        
        # 降低图片质量
        for page in writer.pages:
            for img in page.images:
                try:
                    img.replace(img.image, quality=quality)
                except Exception as e:
                    print(f"图片压缩失败: {e}")
        
        # 压缩内容流
        for page in writer.pages:
            try:
                page.compress_content_streams()
            except Exception as e:
                print(f"内容流压缩失败: {e}")
        
        # 写入输出文件
        with open(output_path, "wb") as f:
            writer.write(f)
        
        return True
        
    except ImportError:
        print("pypdf未安装，请运行: pip install pypdf")
        return False
    except Exception as e:
        print(f"pypdf压缩失败: {e}")
        return False


def compress_pdf_pikepdf(input_path, output_path):
    """
    使用pikepdf压缩PDF文件
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
    
    Returns:
        bool: 压缩是否成功
    """
    try:
        import pikepdf
        
        print(f"使用pikepdf压缩PDF...")
        
        # 打开PDF
        pdf = pikepdf.open(input_path)
        
        # 保存并压缩
        pdf.save(output_path, 
                 compress_streams=True,
                 object_stream_mode=pikepdf.ObjectStreamMode.generate)
        
        pdf.close()
        
        return True
        
    except ImportError:
        print("pikepdf未安装，请运行: pip install pikepdf")
        return False
    except Exception as e:
        print(f"pikepdf压缩失败: {e}")
        return False


def compress_pdf_ghostscript(input_path, output_path, quality='ebook'):
    """
    使用Ghostscript压缩PDF文件
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
        quality (str): 压缩质量等级
            - 'screen': 72dpi, 最小文件大小
            - 'ebook': 150dpi, 中等质量
            - 'printer': 300dpi, 高质量
            - 'prepress': 300dpi, 最高质量
    
    Returns:
        bool: 压缩是否成功
    """
    try:
        import subprocess
        
        print(f"使用Ghostscript压缩PDF (质量: {quality})...")
        
        # 查找Ghostscript
        gs_commands = ['gswin64c', 'gswin32c', 'gs', 'gs.exe']
        gs_path = None
        
        for cmd in gs_commands:
            try:
                result = subprocess.run([cmd, '--version'], 
                                       capture_output=True, 
                                       text=True)
                if result.returncode == 0:
                    gs_path = cmd
                    break
            except FileNotFoundError:
                continue
        
        if not gs_path:
            print("Ghostscript未安装")
            print("下载地址: https://www.ghostscript.com/releases/gsdnld.html")
            return False
        
        # 执行压缩
        cmd = [
            gs_path,
            '-sDEVICE=pdfwrite',
            '-dCompatibilityLevel=1.4',
            f'-dPDFSETTINGS=/{quality}',
            '-dNOPAUSE',
            '-dQUIET',
            '-dBATCH',
            '-sOutputFile=' + output_path,
            input_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        
        if result.returncode == 0:
            return True
        else:
            print(f"Ghostscript错误: {result.stderr}")
            return False
            
    except Exception as e:
        print(f"Ghostscript压缩失败: {e}")
        return False


def get_file_size_kb(path):
    """获取文件大小（KB）"""
    return os.path.getsize(path) / 1024


def compress_pdf(input_path, output_path, target_size_kb=None, quality=80):
    """
    综合压缩PDF文件
    
    Args:
        input_path (str): 输入PDF文件路径
        output_path (str): 输出PDF文件路径
        target_size_kb (int): 目标文件大小（KB），None表示不限制
        quality (int): 图片质量 (1-100)
    
    Returns:
        dict: 压缩结果信息
    """
    # 检查输入文件
    if not os.path.exists(input_path):
        return {"success": False, "error": "输入文件不存在"}
    
    if not input_path.lower().endswith('.pdf'):
        return {"success": False, "error": "文件不是PDF格式"}
    
    # 获取原始大小
    original_size = get_file_size_kb(input_path)
    print(f"\n原始文件大小: {original_size:.2f} KB ({original_size/1024:.2f} MB)")
    
    # 如果已小于目标大小，直接复制
    if target_size_kb and original_size <= target_size_kb:
        import shutil
        shutil.copy2(input_path, output_path)
        print(f"文件已小于目标大小，无需压缩")
        return {
            "success": True,
            "original_size": original_size,
            "compressed_size": original_size,
            "method": "无需压缩"
        }
    
    # 创建临时目录
    temp_dir = os.path.dirname(output_path)
    temp_files = []
    
    # 尝试不同压缩方法
    methods = [
        ("pypdf", lambda: compress_pdf_pypdf(input_path, output_path, quality)),
        ("pikepdf", lambda: compress_pdf_pikepdf(input_path, output_path)),
        ("ghostscript-ebook", lambda: compress_pdf_ghostscript(input_path, output_path, 'ebook')),
        ("ghostscript-screen", lambda: compress_pdf_ghostscript(input_path, output_path, 'screen')),
    ]
    
    best_result = None
    best_size = original_size
    
    for method_name, compress_func in methods:
        print(f"\n尝试方法: {method_name}")
        
        # 创建临时输出路径
        temp_output = os.path.join(temp_dir, f"temp_{method_name}.pdf")
        temp_files.append(temp_output)
        
        # 执行压缩
        success = compress_func()
        
        if success and os.path.exists(temp_output):
            compressed_size = get_file_size_kb(temp_output)
            print(f"压缩后大小: {compressed_size:.2f} KB ({compressed_size/1024:.2f} MB)")
            print(f"压缩率: {(1 - compressed_size/original_size)*100:.1f}%")
            
            # 检查是否达到目标
            if target_size_kb and compressed_size <= target_size_kb:
                # 使用最佳结果
                import shutil
                shutil.move(temp_output, output_path)
                
                # 清理其他临时文件
                for f in temp_files:
                    if f != temp_output and os.path.exists(f):
                        os.remove(f)
                
                return {
                    "success": True,
                    "original_size": original_size,
                    "compressed_size": compressed_size,
                    "compression_ratio": (1 - compressed_size/original_size)*100,
                    "method": method_name
                }
            
            # 记录最佳结果
            if compressed_size < best_size:
                best_size = compressed_size
                best_result = temp_output
    
    # 使用最佳结果
    if best_result and os.path.exists(best_result):
        import shutil
        shutil.move(best_result, output_path)
        
        # 清理其他临时文件
        for f in temp_files:
            if f != best_result and os.path.exists(f):
                try:
                    os.remove(f)
                except:
                    pass
        
        return {
            "success": True,
            "original_size": original_size,
            "compressed_size": best_size,
            "compression_ratio": (1 - best_size/original_size)*100,
            "method": "最佳压缩"
        }
    
    # 所有方法都失败
    return {"success": False, "error": "所有压缩方法都失败"}


def batch_compress(input_dir, output_dir, target_size_kb=None, quality=80):
    """
    批量压缩PDF文件
    
    Args:
        input_dir (str): 输入目录
        output_dir (str): 输出目录
        target_size_kb (int): 目标文件大小（KB）
        quality (int): 图片质量
    """
    # 创建输出目录
    os.makedirs(output_dir, exist_ok=True)
    
    # 查找所有PDF文件
    pdf_files = [f for f in os.listdir(input_dir) if f.lower().endswith('.pdf')]
    
    if not pdf_files:
        print(f"目录 {input_dir} 中没有PDF文件")
        return
    
    print(f"找到 {len(pdf_files)} 个PDF文件")
    
    # 压缩每个文件
    for pdf_file in pdf_files:
        input_path = os.path.join(input_dir, pdf_file)
        output_path = os.path.join(output_dir, pdf_file)
        
        print(f"\n{'='*50}")
        print(f"处理文件: {pdf_file}")
        print(f"{'='*50}")
        
        result = compress_pdf(input_path, output_path, target_size_kb, quality)
        
        if result["success"]:
            print(f"\n✓ 压缩成功!")
            print(f"  原始大小: {result['original_size']:.2f} KB")
            print(f"  压缩后大小: {result['compressed_size']:.2f} KB")
            print(f"  压缩率: {result['compression_ratio']:.1f}%")
        else:
            print(f"\n✗ 压缩失败: {result['error']}")


def main():
    """主函数"""
    parser = argparse.ArgumentParser(description='PDF压缩优化工具')
    
    # 单文件模式
    parser.add_argument('-i', '--input', help='输入PDF文件路径')
    parser.add_argument('-o', '--output', help='输出PDF文件路径')
    
    # 批量模式
    parser.add_argument('-id', '--input-dir', help='输入目录（批量模式）')
    parser.add_argument('-od', '--output-dir', help='输出目录（批量模式）')
    
    # 压缩参数
    parser.add_argument('-t', '--target', type=int, default=None, 
                       help='目标文件大小（KB），如900表示压缩到900KB以内')
    parser.add_argument('-q', '--quality', type=int, default=80,
                       help='图片质量 (1-100)，默认80')
    
    args = parser.parse_args()
    
    # 单文件模式
    if args.input and args.output:
        result = compress_pdf(args.input, args.output, args.target, args.quality)
        
        if result["success"]:
            print(f"\n{'='*50}")
            print("压缩完成!")
            print(f"{'='*50}")
            print(f"原始大小: {result['original_size']:.2f} KB")
            print(f"压缩后大小: {result['compressed_size']:.2f} KB")
            print(f"压缩率: {result['compression_ratio']:.1f}%")
            print(f"输出文件: {args.output}")
        else:
            print(f"\n压缩失败: {result['error']}")
    
    # 批量模式
    elif args.input_dir and args.output_dir:
        batch_compress(args.input_dir, args.output_dir, args.target, args.quality)
    
    # 无参数，显示帮助
    else:
        parser.print_help()
        print("\n示例:")
        print("  单文件: python pdf_compressor.py -i input.pdf -o output.pdf")
        print("  批量:   python pdf_compressor.py -id ./input -od ./output")
        print("  目标:   python pdf_compressor.py -i input.pdf -o output.pdf -t 900")


if __name__ == "__main__":
    main()