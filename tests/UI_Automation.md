# 商品详情页 UI 自动化测试脚本 (基于小程序自动化框架)

## 测试场景：图片展示与切换

```javascript
const automator = require('miniprogram-automator');

automator.launch({
  projectPath: 'd:/HotelManger/xiaochengxu',
}).then(async miniProgram => {
  const page = await miniProgram.reLaunch('/pages/goodsDetail/goodsDetail?id=1');
  await page.waitFor(2000); // 等待页面加载

  // 1. 验证首屏主图加载
  const mainImage = await page.$('.main-image');
  const src = await mainImage.attribute('src');
  console.log('Main image src:', src);
  if (!src) throw new Error('主图加载失败');

  // 2. 验证缩略图展示 (至多 8 张)
  const thumbnails = await page.$$('.thumbnail-item');
  console.log('Thumbnail count:', thumbnails.length);
  if (thumbnails.length > 8) throw new Error('缩略图数量超过限制');

  // 3. 验证点击切换功能
  if (thumbnails.length > 1) {
    await thumbnails[1].tap();
    await page.waitFor(500); // 等待 300ms 动画 + 缓冲
    const newSrc = await mainImage.attribute('src');
    console.log('New main image src:', newSrc);
    if (newSrc === src) throw new Error('主图切换失败');
  }

  // 4. 验证手势缩放预览
  await mainImage.tap();
  await page.waitFor(1000);
  // 在预览状态下，通常无法直接通过选择器操作，需要通过模拟手势或检查系统弹窗状态
  console.log('Preview image triggered');

  await miniProgram.close();
});
```

## 性能验证指标
- **首屏加载时间 (First Screen Time)**: 检查 console 日志中的 `[性能监控] 首屏图片加载时间`。
- **加载成功率 (Load Success Rate)**: 检查 console 日志中的 `[性能监控] 图片加载失败率`。
- **切换流畅度**: 验证切换动画时长是否在 300ms 左右。

## 异常处理验证
- **模拟断网/图片 404**: 检查是否显示 `.error-placeholder` 占位符。
- **点击重试**: 点击 `.retry-btn` 后应重新触发 `initImageDisplay`。
