"""Browser acceptance test. Start a normal static server at repo root. Set ASTRA_URL and optionally CHROMIUM."""
import os,re,sys,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
url=os.environ.get('ASTRA_URL','http://127.0.0.1:48627/')
exe=os.environ.get('CHROMIUM');fails=[];checks=[]
def ok(name,condition=True):
 if not condition:raise AssertionError(name)
 checks.append(name)
def jump(page,selector,fraction=0):
 page.evaluate("""([s,t])=>{const v=document.querySelector(s),st=v.querySelector('.stage'),n=document.querySelector('header').offsetHeight;scrollTo(0,Math.round(scrollY+v.getBoundingClientRect().top-n+(v.offsetHeight-st.offsetHeight)*t))}""",[selector,fraction])
 page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
with sync_playwright() as pw:
 kwargs={'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 if exe:kwargs['executable_path']=exe
 browser=pw.chromium.launch(**kwargs)
 for w,h,mode in [(1365,850,'no-preference'),(390,844,'no-preference'),(844,390,'no-preference'),(375,750,'reduce')]:
  mobile=w<500;tag=f'{w}x{h} {mode}'
  c=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=mobile,reduced_motion=mode,accept_downloads=True)
  page=c.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)));bad=[];page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None);page.set_default_timeout(5500)
  try:
   resp=page.goto(url,wait_until='networkidle');ok(tag+' entry',resp.status==200 and 'VIGA' in page.title());page.evaluate('()=>document.fonts.ready')
   ok(tag+' no width overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
   if mobile:
    page.get_by_role('button',name=re.compile('Index')).click();expect(page.locator('#mobileNav')).to_be_visible();page.locator('#mobileNav a[href="#services"]').click();expect(page.locator('#mobileNav')).to_be_hidden();ok(tag+' mobile menu')
   if mode!='reduce':
    jump(page,'#top',0);a=page.locator('#hoist').get_attribute('style');jump(page,'#top',.86);b=page.locator('#hoist').get_attribute('style');ok(tag+' hoist movement',a!=b)
    jump(page,'#services',0);deg=page.locator('.wheel').first.get_attribute('transform');page.get_by_role('button',name='Go to capability 3').click();expect(page.locator('#serviceCounter')).to_have_text('03 — 04');ok(tag+' truck wheels and capability rail',page.locator('.wheel').first.get_attribute('transform')!=deg)
    jump(page,'#services',.94);ok(tag+' container 110 degrees',page.locator('.portal').evaluate("e=>parseFloat(e.style.getPropertyValue('--open'))>=109"));jump(page,'#services',.99);ok(tag+' container traversal',page.locator('.portal').evaluate("e=>Number(e.style.getPropertyValue('--zoom'))>10"))
    ok(tag+' real 3D door geometry',page.locator('#haulCanvas').get_attribute('data-doors')=='110')
    ok(tag+' real camera crosses rear sill',float(page.locator('#haulCanvas').get_attribute('data-camera').split(',')[1])>-6.51)
   else:ok(tag+' reduced motion full capabilities',page.locator('.rail').evaluate("e=>getComputedStyle(e).display==='grid'"))
   jump(page,'#project');page.get_by_role('button',name='View Groundworks').click();expect(page.locator('#day')).to_have_text('001')
   for i,name in enumerate(['First lift','Core & shell','Topping out','Envelope','Handover']):
    page.get_by_role('button',name='View '+name,exact=True).click();expect(page.locator('#phaseName')).to_have_text(name)
   expect(page.locator('#day')).to_have_text('640');ok(tag+' 6 stages and day 001–640');page.wait_for_function("Array.from(document.querySelectorAll('.tower-plate img')).every(i=>i.complete&&i.naturalWidth===1000)")
   ok(tag+' floor count',page.locator('#floors g').count()==15)
   page.locator('#floor').select_option('7');page.get_by_role('button',name=re.compile('Enter floor')).click();expect(page.locator('#interiorDialog')).to_be_visible();expect(page.locator('#roomTitle')).to_have_text('Level 07');ok(tag+' floor deep link',page.url.endswith('#level-07'))
   for i,s in enumerate(['Raw shell','First fix','Finish work','Furnished']):
    page.locator('#roomTabs').get_by_role('button',name=s).click();expect(page.locator('#roomPhaseText')).to_have_text('STAGE 0'+str(i+1)+' / '+s.upper());ok(tag+' interior '+s)
   page.go_back();expect(page.locator('#interiorDialog')).to_be_hidden();ok(tag+' browser Back dismisses')
   page.get_by_role('button',name='View Handover').click();region=page.locator('#floors g[data-level="15"]');region.focus();page.keyboard.press('Enter');expect(page.locator('#roomTitle')).to_have_text('Level 15');page.keyboard.press('Escape');expect(page.locator('#interiorDialog')).to_be_hidden();ok(tag+' focus and keyboard floor')
   # Verify a real pointer ray on the front face of each storey, not just a keyboard activation.
   page.get_by_role('button',name='View Handover').click()
   if mode=='reduce':page.locator('.tower-plate').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
   for n in range(1,16):
    poly=page.locator(f'#floors g[data-level="{n}"] polygon').first
    xy=poly.evaluate('e=>{const p=e.ownerSVGElement.createSVGPoint(),arr=Array.from(e.points);p.x=arr.reduce((a,b)=>a+b.x,0)/arr.length;p.y=arr.reduce((a,b)=>a+b.y,0)/arr.length;const s=p.matrixTransform(e.getScreenCTM());return [s.x,s.y]}')
    target=page.evaluate('([x,y])=>document.elementFromPoint(x,y)?.closest("[data-level]")?.dataset.level',xy)
    ok(tag+f' level {n} hit zone',target==str(n))
   page.mouse.click(*xy);expect(page.locator('#roomTitle')).to_have_text('Level 15');page.keyboard.press('Escape');expect(page.locator('#interiorDialog')).to_be_hidden()
   jump(page,'#fitout');page.locator('#fitTabs').get_by_role('button',name='Furnished').click();expect(page.locator('#fitTabs button').last).to_have_attribute('aria-pressed','true');ok(tag+' fitout control')
   page.locator('#fleet').scroll_into_view_if_needed();page.wait_for_function("document.querySelector('.machine img').naturalWidth===1120");ok(tag+' loader loads')
   page.get_by_role('button',name=re.compile('Build a project brief')).click();expect(page.locator('#briefDialog')).to_be_visible();page.locator('#briefForm input').fill('North Yard');page.locator('#briefForm textarea').fill('Local worksheet test')
   with page.expect_download() as dl:page.get_by_role('button',name=re.compile('Download brief')).click()
   ok(tag+' local worksheet',dl.value.suggested_filename=='astra-project-brief.txt' and 'North Yard' in Path(dl.value.path()).read_text());page.keyboard.press('Escape')
   # Exercise direct navigation from a genuinely new browser page and in-modal hash changes.
   direct=c.new_page();direct.on('pageerror',lambda e:errs.append(str(e)))
   direct.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
   direct.goto(url.split('#')[0]+'#level-07')
   expect(direct.locator('#interiorDialog')).to_be_visible()
   expect(direct.locator('#roomTitle')).to_have_text('Level 07');ok(tag+' fresh direct floor link')
   direct.locator('#interiorDialog [data-close]').click();expect(direct.locator('#interiorDialog')).to_be_hidden()
   ok(tag+' direct floor close returns to project',direct.url.endswith('#project'))
   direct.evaluate("location.hash='#level-07'");expect(direct.locator('#interiorDialog')).to_be_visible()
   direct.locator('#roomTabs button').last.click()
   direct.evaluate("location.hash='#level-12'");expect(direct.locator('#roomTitle')).to_have_text('Level 12')
   expect(direct.locator('#roomPhaseText')).to_have_text('STAGE 01 / RAW SHELL');ok(tag+' change route in open room')
   direct.go_back();expect(direct.locator('#roomTitle')).to_have_text('Level 07');ok(tag+' back navigates between linked rooms')
   direct.go_forward();expect(direct.locator('#roomTitle')).to_have_text('Level 12');ok(tag+' forward navigates between linked rooms')
   direct.locator('#interiorDialog [data-close]').click();expect(direct.locator('#interiorDialog')).to_be_hidden();ok(tag+' close changed direct floor',direct.url.endswith('#project'))
   direct.close()
   ok(tag+' no runtime or resource errors',not errs and not bad)
  except Exception as e:fails.append(tag+': '+str(e)+' '+str(errs)+' '+str(bad));print(fails[-1],flush=True)
  c.close()
 browser.close()
print(str(len(checks))+' checks passed; '+str(len(fails))+' failed viewport runs.',flush=True)
if fails:sys.exit(1)

