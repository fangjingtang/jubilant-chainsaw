# 小程序动画系统设计规范与接入指南

## 1. 设计规范 (Animation Standards)

### 1.1 缓动函数 (Easing Functions)
- **Standard (Ease-in-out)**: `cubic-bezier(0.4, 0, 0.2, 1)` - 用于页面入场、状态切换。
- **Decelerate (Ease-out)**: `cubic-bezier(0, 0, 0.2, 1)` - 用于弹窗弹出。
- **Accelerate (Ease-in)**: `cubic-bezier(0.4, 0, 1, 1)` - 用于元素消失。

### 1.2 持续时间 (Durations)
- **Interactive (150ms)**: 按钮点击、开关切换。
- **Transitions (300ms)**: 弹窗、侧边栏、中等规模的布局变动。
- **Complex (500ms)**: 页面初次加载、大型引导动画。

---

## 2. 动画组件库 (Component Library)

### 2.1 全局 CSS 类 (app.wxss)
- `.hover-scale`: 点击时轻微缩放。
- `.hover-opacity`: 点击时改变透明度。
- `.fade-in-up`: 元素向上渐显入场。
- `.stagger-item`: 列表项错开入场（配合 `style="animation-delay: ..."`）。
- `.skeleton-blink`: 骨架屏流光效果。
- `.breath-anim`: 呼吸微动效果。
- `.spin`: 旋转加载效果。

### 2.2 弹窗组件 (animate-popup)
**使用示例**:
```json
{
  "usingComponents": {
    "animate-popup": "/components/animate-popup/animate-popup"
  }
}
```
```html
<animate-popup show="{{showPopup}}" position="bottom" bind:close="onClose">
  <view class="p-20">这是弹窗内容</view>
</animate-popup>
```

---

## 3. 性能优化建议 (Performance Tips)

1. **GPU 加速**: 优先使用 `transform` (translate, scale) 和 `opacity` 进行动画，避免触发重排 (Reflow)。
2. **避免掉帧**: 
   - 动画期间减少 `setData` 的数据量。
   - 复杂的 Canvas 动画应在 `requestAnimationFrame` 中执行。
3. **分层渲染**: 对高频动画元素使用 `will-change` 属性。

---

## 4. 性能监控指标 (Metrics)
- **帧率 (FPS)**: 目标 60fps。可通过微信开发者工具 -> 性能面板 -> Rendering 查看。
- **内存消耗**: 确保动画结束后，相关资源（如定时器、Canvas 实例）已销毁。
- **首屏渲染时间**: Staggered 动画不应显著延迟首屏交互。
