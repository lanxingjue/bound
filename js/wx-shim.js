/**
 * wx API 浏览器兼容层 (shim)
 * 让微信小游戏可以在浏览器中直接运行调试
 */
(function () {
  if (typeof wx !== 'undefined') return; // 已有原生 wx

  const canvas = document.querySelector('canvas') || (() => {
    const c = document.createElement('canvas');
    document.body.prepend(c);
    return c;
  })();

  window.wx = {
    // ----- 画布 -----
    createCanvas() { return canvas; },

    // ----- 系统信息 -----
    getSystemInfoSync() {
      return {
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight,
        pixelRatio: window.devicePixelRatio || 1,
        platform: navigator.platform || 'browser',
        language: navigator.language || 'zh-CN',
        brand: navigator.userAgent,
        model: navigator.userAgent,
      };
    },

    // ----- 触摸事件 -----
    _touchHandlers: { start: [], move: [], end: [] },

    onTouchStart(cb) {
      this._touchHandlers.start.push(cb);
      canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const wxEvent = normalizeTouchEvent(e, 'touchstart');
        cb(wxEvent);
      }, { passive: false });
      // 鼠标支持：仅左键
      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const wxEvent = mouseToTouchEvent(e, 'touchstart');
        cb(wxEvent);
      });
    },

    onTouchMove(cb) {
      this._touchHandlers.move.push(cb);
      canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const wxEvent = normalizeTouchEvent(e, 'touchmove');
        cb(wxEvent);
      }, { passive: false });
      canvas.addEventListener('mousemove', (e) => {
        if (e.buttons > 0) {
          const wxEvent = mouseToTouchEvent(e, 'touchmove');
          cb(wxEvent);
        }
      });
    },

    onTouchEnd(cb) {
      this._touchHandlers.end.push(cb);
      canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        const wxEvent = normalizeTouchEvent(e, 'touchend');
        cb(wxEvent);
      }, { passive: false });
      // mouseup 绑到 document：防止在 canvas 外松开导致 block 永久丢失
      const mouseupHandler = (e) => {
        if (e.button !== 0) return;
        const wxEvent = mouseToTouchEvent(e, 'touchend');
        cb(wxEvent);
      };
      canvas.addEventListener('mouseup', mouseupHandler);
      document.addEventListener('mouseup', mouseupHandler);
    },

    // ----- 存储 -----
    getStorageSync(key) {
      try {
        return JSON.parse(localStorage.getItem(key));
      } catch { return null; }
    },

    setStorageSync(key, data) {
      localStorage.setItem(key, JSON.stringify(data));
    },

    // ----- 震动 -----
    vibrateShort() {},

    // ----- 性能/帧率 -----
    requestAnimationFrame: (cb) => requestAnimationFrame(cb),

    // ----- 日志 -----
    reportMonitor() {},
  };

  // ----- 辅助函数 -----
  function normalizeTouchEvent(e, type) {
    const rect = canvas.getBoundingClientRect();
    const touches = Array.from(e.touches).map((t, i) => ({
      identifier: i,
      x: (t.clientX - rect.left) * (canvas.width / rect.width),
      y: (t.clientY - rect.top) * (canvas.height / rect.height),
    }));
    return {
      type,
      touches,
      changedTouches: touches,
      timeStamp: Date.now(),
    };
  }

  function mouseToTouchEvent(e, type) {
    const rect = canvas.getBoundingClientRect();
    const touch = {
      identifier: 0,
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
    return {
      type,
      touches: [touch],
      changedTouches: [touch],
      timeStamp: Date.now(),
    };
  }

  // 窗口尺寸变化时重设 canvas
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // roundRect polyfill (兼容老浏览器)
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      if (typeof r === 'number') r = [r, r, r, r];
      const [tl, tr, br, bl] = r.length === 4 ? r : [r[0], r[0], r[0], r[0]];
      this.moveTo(x + tl, y);
      this.lineTo(x + w - tr, y);
      this.quadraticCurveTo(x + w, y, x + w, y + tr);
      this.lineTo(x + w, y + h - br);
      this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
      this.lineTo(x + bl, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - bl);
      this.lineTo(x, y + tl);
      this.quadraticCurveTo(x, y, x + tl, y);
      this.closePath();
      return this;
    };
  }

  console.log('[wx-shim] 微信 API 兼容层已加载，可在浏览器运行');
})();
