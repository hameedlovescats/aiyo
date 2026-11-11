
### v007 fix: the browser was showing old code
- Hameed's Opera kept old copies of app.js and styles.css even after a reload, so the menu-jump fix never reached his screen.
- Every page now loads styles.css?v=007, app.js?v=007 and map.js?v=007. For the next version, run `python D:\AIYO\_build\stamp.py 008` inside D:\AIYO\site.
- The preview server is now D:\AIYO\_build\serve.py instead of `python -m http.server`. It's still only reachable from this laptop on 127.0.0.1:5180, and it tells the browser not to cache, so a normal reload always shows the latest files.
