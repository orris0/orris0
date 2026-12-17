/* Group Media Network top navigation — shared by Family Media Network public pages.
   Adapted from Orris's Group Media Network page (Book 1-4 Superfish bar,
   GROUP MEDIA NETWORK header, Shelters Directory, welcome banner).
   Corrections for the live public site: this is a public static hub, not a
   secure private space; private member access is not open yet. Book links go
   to real pages. No second Light button: the page toggle remains the only one. Tourorris and StretchTek keep their own branding. The main row links the
   Family Media Network sections (home, oversight, rights, membership,
   volunteer advocates, healing coalition, Facebook Page) on every page
   that loads this script. */
(function () {
  if (document.getElementById('gmn-top')) return;
  var css = [
    '#gmn-top{font-family:"Trebuchet MS",Arial,sans-serif}',
    '#gmn-top .gmn-books{background:#0a1e3e;display:flex;gap:.25rem;overflow-x:auto;scrollbar-width:none;padding:0 .5rem}',
    '#gmn-top .gmn-books a{color:#fff;text-decoration:none;font-weight:700;font-size:.86rem;white-space:nowrap;padding:.38rem .6rem}',
    '#gmn-top .gmn-books a:hover,#gmn-top .gmn-books a:focus-visible{background:#132c57;color:#f5b921}',
    '#gmn-top .gmn-head{background:#0d2447;display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.32rem .8rem;border-top:1px solid #1d3a6b}',
    '#gmn-top .gmn-logo{color:#f5b921;text-decoration:none;font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:1rem;margin-right:auto}',
    '#gmn-top .gmn-btn{border:1px solid rgba(245,185,33,.6);color:#f5b921;background:transparent;text-decoration:none;border-radius:.55rem;padding:.38rem .7rem;font-weight:700;font-size:.82rem;cursor:pointer}',
    '#gmn-top .gmn-btn:hover,#gmn-top .gmn-btn:focus-visible{background:rgba(245,185,33,.12)}',
    '#gmn-top .gmn-welcome{background:#b91c1c;color:#fff;text-align:center;padding:.3rem 2.2rem .3rem .8rem;font-size:.8rem;line-height:1.3;position:relative}',
    '#gmn-top .gmn-welcome button{position:absolute;right:.4rem;top:50%;transform:translateY(-50%);background:none;border:0;color:#fff;font-size:1.15rem;cursor:pointer;line-height:1}',
    '#gmn-top .gmn-main{background:#132c57;display:flex;gap:.15rem;overflow-x:auto;scrollbar-width:none;padding:.25rem .5rem}',
    '#gmn-top .gmn-main a{color:#dbe7ff;text-decoration:none;font-weight:700;font-size:.85rem;white-space:nowrap;padding:.55rem .65rem;border-radius:.5rem;min-height:44px;display:inline-flex;align-items:center}',
    '#gmn-top .gmn-main a:hover,#gmn-top .gmn-main a:focus-visible{background:#1d3a6b;color:#f5b921}',
    '#gmn-top .gmn-main a[aria-current="page"]{background:#f5b921;color:#0a1e3e}',
    '@media(max-width:640px){#gmn-top .gmn-logo{font-size:.85rem;letter-spacing:.07em}#gmn-top .gmn-books a{font-size:.78rem;padding:.35rem .45rem}}'
  ].join('');
  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  var wrap = document.createElement('div'); wrap.id = 'gmn-top';
  wrap.innerHTML =
    '<nav class="gmn-books" aria-label="Book documentation navigation">' +
    '<a href="https://orris0.github.io/Creating-a-website/">Book 1: HTML5 &amp; CSS3</a>' +
    '<a href="https://orris0.github.io/Creating-a-website/lessons/event-delegation.html">Book 2: JS &amp; Dynamic Media</a>' +
    '<a href="/#dashboard">Book 3: Advanced UI Systems</a>' +
    '<a href="/oversight/#dossiers">Book 4: Security &amp; Registries</a></nav>' +
    '<div class="gmn-head"><a class="gmn-logo" href="/">Group Media Network</a>' +
    '<a class="gmn-btn" href="/oversight/#dossiers">Shelters Directory</a>' +
    '</div>' +
    '<nav class="gmn-main" aria-label="Family Media Network">' +
    '<a href="/">Home</a>' +
    '<a href="/oversight/">Shelter Oversight</a>' +
    '<a href="/know-your-rights/">Know Your Rights</a>' +
    '<a href="/membership/">Membership</a>' +
    '<a href="/volunteer-advocates/">Volunteer Advocates</a>' +
    '<a href="/healing-coalition/">Healing Coalition</a>' +
    '<a href="/shelter-media/">Shelter Media</a>' +
    '<a href="/learn/">Learn</a>' +
    '<a href="/apps/">Apps</a>' +
    '<a href="https://www.facebook.com/familymedianetwork">Facebook Page</a></nav>' +
    '<div class="gmn-welcome" id="gmn-welcome"><strong>WELCOME:</strong> Family Media Network public hub for group members &amp; family media sharing preview \u2014 private member access is not open yet.' +
    '<button type="button" aria-label="Dismiss welcome banner">&times;</button></div>';
  var here = window.location.pathname;
  if (here.length > 1 && here.slice(-1) !== '/') here += '/';
  var mainLinks = wrap.querySelectorAll('.gmn-main a');
  for (var i = 0; i < mainLinks.length; i++) {
    if (mainLinks[i].getAttribute('href') === here) mainLinks[i].setAttribute('aria-current', 'page');
  }
  var crisis = document.querySelector('.crisis-banner');
  if (crisis && crisis.parentNode) crisis.parentNode.insertBefore(wrap, crisis.nextSibling);
  else document.body.insertBefore(wrap, document.body.firstChild);
  try { if (sessionStorage.getItem('gmn-welcome-dismissed')) document.getElementById('gmn-welcome').remove(); } catch (e) {}
  var dismiss = wrap.querySelector('#gmn-welcome button');
  if (dismiss) dismiss.addEventListener('click', function () { try { sessionStorage.setItem('gmn-welcome-dismissed','1'); } catch (e) {} document.getElementById('gmn-welcome').remove(); });
  /* No Light button here: pages with a theme keep their single existing toggle. */
})();
