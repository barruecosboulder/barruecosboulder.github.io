const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const origin='https://barruecosboulder.github.io'
const paths=['/la-vigen/','/decotador/','/el-tiburon/','/trabubulandia/']
const routes={'':'',entorno:'entorno/',historico:'historico/',sectores:'sectores/'}
paths.forEach((v,i)=>routes['sector/'+i]=v.slice(1))
function write(name,body){
 fs.mkdirSync('dist/'+require('node:path').dirname(name),{recursive:true})
 fs.writeFileSync('dist/'+name,body)
}
const hash=data=>crypto.createHash('sha256').update(data).digest('hex').slice(0,14)
let html=fs.readFileSync('index.html','utf8').replace(/data:(?:image|video)\/(avif|jpeg|webp|png|mp4);base64,([A-Za-z0-9+/=]+)/g,(_,ext,data)=>{
 const bytes=Buffer.from(data,'base64'),name='media/'+hash(bytes)+'.'+ext
 write(name,bytes)
 return '/'+name
})
function links(str){
 return str.replace(/href="#(inicio|entorno|historico|sectores|sector\/\d+)(\/[\d.]+)?"/g,(_,key,num)=>'href="/'+(routes[key]||'')+(num?'#'+key+num:'')+'"')
}
let js=html.split('<script>')[1].split('</script>')[0]
js='const routes='+JSON.stringify(routes)+'\n'+'const currentRoute=()=>location.hash||("#"+document.body.dataset.route)\n'+js
 .replace('let page=location.hash.slice(1)','let page=currentRoute().slice(1)')
 .replace(/function buscar\(\)\{[^]*?f.showModal\(\)\}/,part=>part.replaceAll('location.hash','currentRoute()'))
 .replace('wxLoad();if(!inside', "for(const a of main.querySelectorAll('a[href^=\"#\"]')){let key=a.getAttribute('href').slice(1),[kind,id,num]=key.split('/');if(kind==='sector')a.href='/'+routes[kind+'/'+id]+(num?'#'+key:'');else if(routes[key])a.href='/'+routes[key]} wxLoad();if(!inside")
js=js.replace('wxLoad();if(!inside',`if(main.querySelector('h2')&&!main.querySelector('h1'))main.querySelector('h2').setAttribute('aria-level','1');wxLoad();if(!inside`)
const asset='guia-'+hash(js)+'.js'
write(asset,js)
let template=links(html.split('<script>')[0]).replace(/<meta name="robots"[^]*?<style>/,'<!--META--><style>').replace('<html lang="es">','<html lang="es"><head>').replace('<header>','</head><body data-route="ROUTE"><header>').replace(' · Demo ·',' · ')
const main={querySelector:()=>null,querySelectorAll:()=>[]},rows={},form={addEventListener(){}}
const env=vm.createContext({document:{querySelector:q=>q==='main'?main:{querySelector:()=>form},getElementById:k=>k==='trRows'?rows:null,addEventListener(){},body:{dataset:{route:''}}},window:{},location:{hash:''},ResizeObserver:class{observe(){}},matchMedia:()=>({matches:true}),scrollTo(){},setInterval(){}})
const run=code=>vm.runInContext(code,env,{timeout:5000})
run(js.split('window.onhashchange=render')[0]+'\ntrStart=()=>trFill(tib);wxLoad=()=>{}')
const names=run('sec'),counts=run('sec.map((_,i)=>sources[i].tib.length)'),total=run('bloques.length')
const meta={
 '':['Barruecos Boulder','Guía de escalada en Los Barruecos, Malpartida de Cáceres. Croquis, grados, fotos y ubicación de La Vi’gen, Decotador, El Tiburón y Trabubulandia.'],
 sectores:['Sectores de escalada en Los Barruecos','Consulta los cuatro sectores de escalada en bloque de Los Barruecos. Filtra por grado, estilo y orientación entre '+total+' bloques y variantes.'],
 entorno:['Escalada en Los Barruecos, Malpartida de Cáceres','Acceso desde Peñas del Tesoro, granito, estilos, temporada y restricciones de escalada en el Monumento Natural de Los Barruecos.'],
 historico:['Historia de la escalada en Los Barruecos','Guías antiguas, croquis y artículos sobre la escalada en bloque y las maratones bloqueras de Los Barruecos, Malpartida de Cáceres.']
}
const urls=[]
for(const [route,path] of Object.entries(routes)){
 env.document.body.dataset.route=route
 rows.innerHTML=''
 run('render()')
 let body=links(main.innerHTML)
 const i=paths.indexOf('/'+path),url=origin+'/'+path
 if(i>=0){
  if((rows.innerHTML.match(/class="route trLine"/g)||[]).length!==counts[i])throw Error(route)
  body=body.replace('id="trRows"></div>',()=> 'id="trRows">'+rows.innerHTML+'</div>')
  meta[route]=[names[i]+' · Escalada en Los Barruecos','Croquis '+(i===0?'provisional ':'')+'de '+names[i]+' en Los Barruecos, Malpartida de Cáceres. Consulta '+counts[i]+' bloques y variantes, sus grados, orientación y ubicación.']
 }
 if(route)body=body.replace('<h2>','<h2 aria-level="1">')
 const [label,desc]=meta[route],title=label+(route?' | Barruecos Boulder':'')
 const image=origin+run('cover20')
 let head='<title>'+title+'</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+title+'"><meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:description" content="'+desc+'"><meta property="og:image" content="'+image+'">'
 head+='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':route?'WebPage':'WebSite',name:label,url,description:desc,inLanguage:'es',image})+'</script>'
 if(!route)head+='<meta name="google-site-verification" content="Z7bzr42RLX-4MaSUc-YXIQ7iazDrUtV6CZPKZ7BUC1E" /><meta name="msvalidate.01" content="6188AB0B7FCC040F60ADD9F63B95AEC0" />'
 const page=template.replace('<!--META-->',()=>head).replace('data-route="ROUTE"','data-route="'+route+'"').replace('<main></main>',()=>'<main>'+body+'</main>')+'<script src="/'+asset+'"></script></body></html>'
 if(page.includes('noindex')||!page.includes('rel="canonical"'))throw Error(path)
 write(path+'index.html',page);urls.push(url)
}
write('google351daae692b940ee.html','google-site-verification: google351daae692b940ee.html')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('\n')+'</urlset>')
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
console.log(urls.length,'páginas',total,'entradas')

