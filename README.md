# Recipe Clean Card

Strip ads and life stories from recipe pages and keep a clean ingredient and steps card. Static site with a bookmarklet, no tracking.

![Preview](screenshots/preview.png)

## Use

Static site. Download the ZIP from the [latest release](../../releases/latest) and upload the contents to any web host, or open `index.html` locally. No server code, no tracking, no CDN.

Static site, no libraries, no tracking. Upload folder contents to any web host.  
How it works: a bookmarklet reads the schema.org Recipe data already inside the page you are viewing and opens this tool with it in the URL hash. Or paste text / page source.  
Limit: a static site cannot fetch another site by URL (browser CORS), so "paste a link" is not supported. Recipe photo hotlinks from the original site (CSP allows https images).  

License: MIT for this project's own code. Bundled libraries keep their own licenses (see assets/LICENSE-*.txt).

Created by [Dulal Das](https://www.facebook.com/share/1CJkZsQtna/).
