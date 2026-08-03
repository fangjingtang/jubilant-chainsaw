# AI推荐模块样式修改计划

## 需求概述

将AI推荐模块的样式修改为与商品列表相同的横向布局：
- 图片在左侧，大小为 180rpx x 180rpx
- 商品信息在右侧
- 布局与商品列表项一致

---

## 当前布局分析

### 当前 WXML 结构

```html
<view class="ai-recommend-section">
  <view class="section-header">
    <text class="section-title">✨ AI智能推荐</text>
    <text class="section-subtitle">{{aiRecommendReason}}</text>
  </view>
  <scroll-view class="recommend-scroll" scroll-x>
    <view class="recommend-list">
      <view class="recommend-item">
        <image class="recommend-image" />  <!-- 图片在上方 -->
        <view class="recommend-info">      <!-- 信息在下方 -->
          <text class="recommend-title">{{item.title}}</text>
          <text class="recommend-price">¥{{item.price}}</text>
        </view>
      </view>
    </view>
  </scroll-view>
</view>
```

### 当前 WXSS 样式

```css
.recommend-item {
  flex-shrink: 0;
  width: 200rpx;           /* 固定宽度 */
  /* 纵向布局 */
}

.recommend-image {
  width: 100%;
  height: 180rpx;          /* 图片高度 */
}

.recommend-info {
  padding: 16rpx;
}
```

---

## 修改方案

### 步骤 1：修改 WXML 结构

**文件**: `pages/index/index.wxml`

**修改内容**：
- 将 `recommend-item` 改为横向布局结构
- 图片移到左侧
- 商品信息移到右侧，添加更多信息字段

**修改后的结构**：
```html
<view class="ai-recommend-section">
  <view class="section-header">
    <text class="section-title">✨ AI智能推荐</text>
    <text class="section-subtitle">{{aiRecommendReason}}</text>
  </view>
  <scroll-view class="recommend-scroll" scroll-x>
    <view class="recommend-list">
      <view class="recommend-item">
        <!-- 左侧：商品图片 -->
        <image class="recommend-image" src="{{item.images[0]}}" mode="aspectFill"/>
        
        <!-- 右侧：商品信息 -->
        <view class="recommend-info">
          <text class="recommend-title">{{item.title}}</text>
          <text class="recommend-desc">{{item.description || '暂无描述'}}</text>
          <view class="recommend-bottom">
            <text class="recommend-price">¥{{item.price}}</text>
          </view>
          <view class="recommend-meta">
            <text class="seller">卖家：{{item.sellerName || '匿名'}}</text>
          </view>
        </view>
      </view>
    </view>
  </scroll-view>
</view>
```

---

### 步骤 2：修改 WXSS 样式

**文件**: `pages/index/index.wxss`

#### 2.1 修改推荐列表容器

```css
.recommend-list {
  display: flex;
  gap: 20rpx;
}
```

#### 2.2 修改推荐项样式（与商品项一致）

```css
.recommend-item {
  display: flex;              /* 横向布局 */
  flex-direction: row;
  flex-shrink: 0;
  width: 560rpx;              /* 固定宽度，适应横向滚动 */
  background: rgba(255, 255, 255, 0.98);
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 6rpx 24rpx rgba(0, 0, 0, 0.08);
  border: 1rpx solid rgba(102, 126, 234, 0.1);
  transition: all 0.3s ease;
  padding: 20rpx;
  gap: 20rpx;
}
```

#### 2.3 修改图片样式（与商品图片一致）

```css
.recommend-image {
  width: 180rpx;              /* 与商品图片相同 */
  height: 180rpx;             /* 与商品图片相同 */
  border-radius: 12rpx;
  flex-shrink: 0;
  object-fit: cover;
}
```

#### 2.4 修改信息区域样式

```css
.recommend-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}
```

#### 2.5 新增描述样式

```css
.recommend-desc {
  font-size: 24rpx;
  color: #718096;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 8rpx;
}
```

#### 2.6 新增底部信息样式

```css
.recommend-bottom {
  display: flex;
  align-items: baseline;
  margin-bottom: 10rpx;
}

.recommend-meta {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  font-size: 22rpx;
  color: #718096;
  padding-top: 10rpx;
  border-top: 1rpx solid rgba(102, 126, 234, 0.1);
}

.recommend-meta .seller {
  color: #667eea;
  font-weight: 500;
}
```

---

## 修改前后对比

| 项目 | 修改前 | 修改后 |
|------|--------|--------|
| **布局方式** | 纵向（图片在上） | 横向（图片在左） |
| **项宽度** | 200rpx | 560rpx |
| **图片大小** | 100% x 180rpx | 180rpx x 180rpx |
| **信息位置** | 下方 | 右侧 |
| **信息展示** | 标题+价格 | 标题+描述+价格+卖家 |

---

## 视觉效果预览

```
┌─────────────────────────────────────────────────────────────────┐
│ ✨ AI智能推荐                              基于您的浏览历史      │
├─────────────────────────────────────────────────────────────────┤
│  ← 横向滚动 →                                                   │
│                                                                 │
│ ┌──────────┐  ┌────────────────────┐  ┌──────────┐  ┌────────┐ │
│ │          │  │ 商品标题           │  │          │  │ ...    │ │
│ │   图片   │  │ 商品描述...        │  │   图片   │  │        │ │
│ │ 180x180  │  │ ¥99               │  │ 180x180  │  │        │ │
│ │          │  │ 卖家：张三         │  │          │  │        │ │
│ └──────────┘  └────────────────────┘  └──────────┘  └────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 实施步骤

1. **修改 WXML 文件**
   - 调整 `recommend-item` 内部结构为横向布局
   - 添加商品描述字段 `{{item.description}}`
   - 添加卖家信息字段 `{{item.sellerName}}`

2. **修改 WXSS 文件**
   - 修改 `.recommend-item` 为横向布局，宽度 560rpx
   - 修改 `.recommend-image` 尺寸为 180rpx x 180rpx
   - 调整 `.recommend-info` 样式
   - 新增 `.recommend-desc`、`.recommend-bottom`、`.recommend-meta` 样式

3. **测试验证**
   - 在微信开发者工具中预览效果
   - 检查横向滚动是否正常

---

## 注意事项

1. **横向滚动**：保持 `scroll-x` 属性，支持横向滑动浏览
2. **固定宽度**：推荐项使用固定宽度 560rpx，确保横向滚动效果
3. **数据字段**：确保 AI 推荐返回的数据包含 `description` 和 `sellerName` 字段
4. **样式统一**：与商品列表项保持视觉一致性
