/**
 * 动画工具类
 * 提供流畅的动画效果，支持离线缓存
 */

// 缓动函数
const easing = {
  linear: t => t,
  easeInQuad: t => t * t,
  easeOutQuad: t => t * (2 - t),
  easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  easeOutCubic: t => (--t) * t * t + 1,
  easeOutBack: t => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeOutElastic: t => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
  }
};

/**
 * 基础动画
 * @param {Object} options - 动画配置
 * @param {Number} options.duration - 动画时长(ms)
 * @param {String} options.easing - 缓动函数名
 * @param {Function} options.onUpdate - 每帧回调
 * @param {Function} options.onComplete - 完成回调
 * @returns {Object} 控制器 { stop }
 */
function animate(options) {
  const {
    duration = 300,
    easing: easingName = 'easeOutQuad',
    onUpdate,
    onComplete
  } = options;

  let startTime = null;
  let animationFrame = null;
  const easeFn = easing[easingName] || easing.easeOutQuad;

  const step = (timestamp) => {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const value = easeFn(progress);

    if (onUpdate) onUpdate(value, progress);

    if (progress < 1) {
      animationFrame = requestAnimationFrame(step);
    } else {
      if (onComplete) onComplete();
    }
  };

  animationFrame = requestAnimationFrame(step);

  return {
    stop: () => {
      if (animationFrame) cancelAnimationFrame(animationFrame);
    }
  };
}

/**
 * 数字滚动动画
 * @param {Object} page - 页面实例
 * @param {String} key - data 中的字段名
 * @param {Number} target - 目标数值
 * @param {Object} options - 配置
 */
function countTo(page, key, target, options = {}) {
  const {
    duration = 800,
    easing: easingName = 'easeOutCubic',
    prefix = '',
    suffix = ''
  } = options;

  const start = page.data[key] || 0;

  animate({
    duration,
    easing: easingName,
    onUpdate: (value) => {
      const current = Math.round(start + (target - start) * value);
      page.setData({ [key]: `${prefix}${current}${suffix}` });
    }
  });
}

/**
 * 页面转场动画（从右滑入）
 * @param {Object} page - 页面实例
 * @param {String} selector - 元素选择器
 */
function slideInRight(page, selector = '.page-content') {
  page.setData({ _animClass: 'slide-in-right' });
  setTimeout(() => page.setData({ _animClass: '' }), 500);
}

/**
 * 页面转场动画（从下弹入）
 * @param {Object} page - 页面实例
 */
function slideUp(page) {
  page.setData({ _animClass: 'scale-bounce-in' });
  setTimeout(() => page.setData({ _animClass: '' }), 600);
}

/**
 * 收藏心跳动画
 * @param {Object} page - 页面实例
 * @param {String} key - 收藏状态字段名
 */
function heartBeat(page, key = 'isFavorite') {
  const current = page.data[key];
  page.setData({
    [key]: !current,
    _heartAnimating: true
  });
  setTimeout(() => page.setData({ _heartAnimating: false }), 600);
}

/**
 * 涟漪点击效果
 * @param {Event} e - 点击事件
 */
function rippleEffect(e) {
  const { clientX, clientY } = e.touches ? e.touches[0] : e.detail;
  const query = wx.createSelectorQuery();
  query.select('.ripple-container').boundingClientRect();
  query.exec((res) => {
    if (res[0]) {
      const { left, top } = res[0];
      const x = clientX - left;
      const y = clientY - top;
      // 触发涟漪 CSS 动画
    }
  });
}

module.exports = {
  easing,
  animate,
  countTo,
  slideInRight,
  slideUp,
  heartBeat,
  rippleEffect
};
