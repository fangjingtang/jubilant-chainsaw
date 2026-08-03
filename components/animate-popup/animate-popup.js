Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
      observer(newVal) {
        if (newVal) {
          this.setData({ rendered: true });
        } else {
          setTimeout(() => {
            if (!this.data.show) {
              this.setData({ rendered: false });
            }
          }, this.data.duration);
        }
      }
    },
    position: {
      type: String,
      value: 'center' // center, top, bottom
    },
    duration: {
      type: Number,
      value: 300
    },
    closeOnClickOverlay: {
      type: Boolean,
      value: true
    }
  },

  data: {
    rendered: false
  },

  methods: {
    onMaskTap() {
      if (this.properties.closeOnClickOverlay) {
        this.triggerEvent('close');
      }
    }
  }
});
