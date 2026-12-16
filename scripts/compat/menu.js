
      (function () {
        document.querySelectorAll('.topbar').forEach(function (bar) {
          var btn = bar.querySelector('.menu-toggle');
          var nav = bar.querySelector('nav');
          if (!btn || !nav) return;

          function setOpen(open) {
            bar.classList.toggle('is-menu-open', open);
            document.body.classList.toggle('menu-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            if (bar.classList.contains('topbar-home') && open) bar.classList.add('show');
            if (bar.classList.contains('topbar-home') && !open) {
              var hero = document.getElementById('hero');
              var edge = hero ? hero.offsetHeight - 16 : window.innerHeight * 0.85;
              bar.classList.toggle('show', window.scrollY >= edge);
            }
          }

          btn.addEventListener('click', function () {
            setOpen(!bar.classList.contains('is-menu-open'));
          });
          nav.addEventListener('click', function (e) {
            if (e.target.closest('a')) setOpen(false);
          });
          document.addEventListener('click', function (e) {
            if (!bar.contains(e.target)) setOpen(false);
          });
          document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setOpen(false);
          });
        });
      })();
