
      (function () {
        if (document.querySelector('.panel')) return;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var fine = window.matchMedia('(pointer: fine)').matches;
        if (reduce || !fine) return;

        var target = window.scrollY;
        var current = target;
        var raf = null;
        var ease = 0.075;
        var wheelScale = 0.72;

        function maxScroll() {
          return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        }

        function tick() {
          current += (target - current) * ease;
          if (Math.abs(target - current) < 0.5) {
            current = target;
            window.scrollTo(0, current);
            raf = null;
            return;
          }
          window.scrollTo(0, current);
          raf = requestAnimationFrame(tick);
        }

        function schedule() {
          if (!raf) raf = requestAnimationFrame(tick);
        }

        window.addEventListener('wheel', function (e) {
          if (e.ctrlKey) return;
          var tag = (document.activeElement && document.activeElement.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable) return;
          e.preventDefault();
          target = Math.max(0, Math.min(maxScroll(), target + e.deltaY * wheelScale));
          schedule();
        }, { passive: false });

        window.addEventListener('scroll', function () {
          if (!raf) {
            target = window.scrollY;
            current = target;
          }
        }, { passive: true });

        window.addEventListener('keydown', function (e) {
          var tag = (document.activeElement && document.activeElement.tagName) || '';
          if (tag === 'INPUT' || tag === 'TEXTAREA') return;
          var step = window.innerHeight * 0.72;
          if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
            e.preventDefault();
            target = Math.min(maxScroll(), target + step);
            schedule();
          } else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
            e.preventDefault();
            target = Math.max(0, target - step);
            schedule();
          } else if (e.key === 'Home') {
            e.preventDefault();
            target = 0;
            schedule();
          } else if (e.key === 'End') {
            e.preventDefault();
            target = maxScroll();
            schedule();
          }
        });
      })();
