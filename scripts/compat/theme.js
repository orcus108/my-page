
      var themeAudioContext = null;

      function getThemeAudioContext() {
        if (!themeAudioContext) {
          themeAudioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        return themeAudioContext;
      }

      function shouldPlayThemeSound() {
        return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      }

      function connectThemeGain(ctx, amount) {
        var gain = ctx.createGain();
        gain.gain.value = amount;
        gain.connect(ctx.destination);
        return gain;
      }

      function playUiWikiClick(ctx, output, amount) {
        var t = ctx.currentTime;
        var noise = ctx.createBufferSource();
        var buf = ctx.createBuffer(1, ctx.sampleRate * 0.008, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 50);
        }
        noise.buffer = buf;

        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 4000 + Math.random() * 1000;
        filter.Q.value = 3;

        var gain = ctx.createGain();
        gain.gain.value = amount * (0.5 + Math.random() * 0.15);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(output);
        noise.start(t);
        noise.onended = function () {
          noise.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
      }

      function playUiWikiToggle(ctx, output, amount) {
        var t = ctx.currentTime;

        var noise = ctx.createBufferSource();
        var buf = ctx.createBuffer(1, ctx.sampleRate * 0.012, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 80);
        }
        noise.buffer = buf;

        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2500;
        filter.Q.value = 4;

        var gain = ctx.createGain();
        gain.gain.value = amount * 0.4;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(output);
        noise.start(t);
        noise.onended = function () {
          noise.disconnect();
          filter.disconnect();
          gain.disconnect();
        };

        var osc = ctx.createOscillator();
        var oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(400, t + 0.03);
        oscGain.gain.setValueAtTime(amount * 0.15, t);
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        osc.connect(oscGain);
        oscGain.connect(output);
        osc.start(t);
        osc.stop(t + 0.04);
        osc.onended = function () {
          osc.disconnect();
          oscGain.disconnect();
        };
      }

      function playUiWikiPop(ctx, output, amount) {
        var t = ctx.currentTime;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.04);

        gain.gain.setValueAtTime(amount * 0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        osc.connect(gain);
        gain.connect(output);
        osc.start(t);
        osc.stop(t + 0.05);
        osc.onended = function () {
          osc.disconnect();
          gain.disconnect();
        };
      }

      function playUiWikiTick(ctx, output, amount) {
        var t = ctx.currentTime;
        var noise = ctx.createBufferSource();
        var buf = ctx.createBuffer(1, ctx.sampleRate * 0.004, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 20);
        }
        noise.buffer = buf;

        var filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 3000;

        var gain = ctx.createGain();
        gain.gain.value = amount * 0.3;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(output);
        noise.start(t);
        noise.onended = function () {
          noise.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
      }

      function playBookTock(ctx, output, amount) {
        var t = ctx.currentTime;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        var filter = ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, t);
        osc.frequency.exponentialRampToValueAtTime(145, t + 0.055);
        filter.type = 'lowpass';
        filter.frequency.value = 1100;
        gain.gain.setValueAtTime(amount * 0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(output);
        osc.start(t);
        osc.stop(t + 0.07);
        osc.onended = function () {
          osc.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
      }

      function playThemeSound(kind) {
        try {
          if (!shouldPlayThemeSound()) return;
          var ctx = getThemeAudioContext();
          function play() {
            var output = connectThemeGain(ctx, 0.72);
            if (kind === 'toggle') playUiWikiToggle(ctx, output, 0.52);
            else if (kind === 'pop') playUiWikiPop(ctx, output, 0.48);
            else if (kind === 'tick') playUiWikiTick(ctx, output, 0.58);
            else if (kind === 'book') playBookTock(ctx, output, 0.8);
            else playUiWikiClick(ctx, output, kind === 'theme' ? 0.95 : 0.42);
            window.setTimeout(function () { output.disconnect(); }, 180);
          }
          if (ctx.state === 'suspended') ctx.resume().then(play).catch(function () {});
          else play();
        } catch (e) {}
      }

      function playThemeClick() {
        playThemeSound('theme');
      }

      function toggleTheme() {
        playThemeClick();
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
      }

      (function () {
        var soundSelectors = [
          ['.theme-toggle', 'none'],
          ['[data-sound="none"]', 'none'],
          ['.menu-toggle', 'none'],
          ['.depth-toggle', 'toggle'],
          ['.section-toggle', 'toggle'],
          ['.book', 'book'],
          ['.lightbox-close', 'none'],
          ['.md-image', 'none'],
          ['.see-all', 'click'],
          ['.card', 'click'],
          ['.entry', 'click'],
          ['.work-text-item', 'click'],
          ['a[href]', 'click'],
          ['button', 'click'],
          ['[role="button"]', 'click']
        ];

        function soundForTarget(target) {
          if (!target || !target.closest) return '';
          if (target.classList && target.classList.contains('lightbox')) return '';
          if (target.closest('input, textarea, select, label')) return '';
          for (var i = 0; i < soundSelectors.length; i++) {
            var match = target.closest(soundSelectors[i][0]);
            if (match) return soundSelectors[i][1];
          }
          return '';
        }

        document.addEventListener('pointerdown', function (event) {
          if (event.button && event.button !== 0) return;
          var kind = soundForTarget(event.target);
          if (!kind || kind === 'none') return;
          playThemeSound(kind);
        }, { passive: true });
      })();
