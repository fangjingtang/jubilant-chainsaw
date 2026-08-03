# 去除AI推荐功能计划

## 需求概述

从首页中完全移除AI推荐功能模块。

---

## 当前代码分析

### WXML 结构 (pages/index/index.wxml)

AI推荐模块位于第 11-43 行：

```html
<!-- AI推荐模块 -->
<view class="ai-recommend-section" wx:if="{{aiRecommendList.length > 0}}">
  <view class="section-header">
    <text class="section-title">✨ AI智能推荐</text>
    <text class="section-subtitle">{{aiRecommendReason}}</text>
  </view>
  <scroll-view class="recommend-scroll" scroll-x>
    <view class="recommend-list">
      <view class="recommend-item hover-scale" ...>
        ...
      </view>
    </view>
  </scroll-view>
</view>
```

### WXSS 样式 (pages/index/index.wxss)

AI推荐相关样式类：
- `.ai-recommend-section`
- `.section-header`
- `.section-title`
- `.section-subtitle`
- `.recommend-scroll`
- `.recommend-list`
- `.recommend-item`
- `.recommend-image`
- `.recommend-info`
- `.recommend-title`
- `.recommend-desc`
- `.recommend-bottom`
- `.recommend-price`
- `.recommend-meta`

---

## 修改方案

### 步骤 1：删除 WXML 中的 AI 推荐模块

**文件**: `pages/index/index.wxml`

**操作**: 删除第 11-43 行的 AI 推荐模块代码

---

### 步骤 2：删除 WXSS 中的 AI 推荐样式

**文件**: `pages/index/index.wxss`

**操作**: 删除以下样式代码块：
- AI推荐模块样式（约第 74-203 行）

---

## 修改前后对比

| 项目 | 修改前 | 修改后 |
|------|--------|--------|
| **AI推荐模块** | 显示 | 已删除 |
| **AI推荐样式** | 存在 | 已删除 |
| **页面结构** | 搜索栏 → AI推荐 → 分类 → 商品列表 | 搜索栏 → 分类 → 商品列表 |

---

## 视觉效果预览

### 修改前

```
┌─────────────────────────────────────┐
│ 搜索栏                              │
├─────────────────────────────────────┤
│ ✨ AI智能推荐                        │
│ [推荐商品横向滚动]                   │
├─────────────────────────────────────┤
│ 分类标签                            │
├─────────────────────────────────────┤
│ 商品列表                            │
└─────────────────────────────────────┘
```

### 修改后

```
┌─────────────────────────────────────┐
│ 搜索栏                              │
├─────────────────────────────────────┤
│ 分类标签                            │
├─────────────────────────────────────┤
│ 商品列表                            │
└─────────────────────────────────────┘
```

---

## 实施步骤

1. **删除 WXML 中的 AI 推荐模块**
   - 删除 `<!-- AI推荐模块 -->` 注释及其后的整个模块代码

2. **删除 WXSS 中的 AI 推荐样式**
   - 删除 `/* AI推荐模块 */` 注释及其后的所有相关样式

3. **验证修改效果**
   - 在微信开发者工具中预览效果
   - 确认页面正常显示，无AI推荐模块

---

## 注意事项

1. **保留其他功能**：确保搜索栏、分类标签、商品列表等其他功能正常
2. **样式清理**：删除所有AI推荐相关样式，避免冗余代码
3. **JS代码**：JS文件中的AI推荐相关代码可以保留（不影响页面显示），也可以后续清理
