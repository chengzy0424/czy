import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const root=fileURLToPath(new URL('.',import.meta.url));

// Both pages have their own small, compressed stylesheet. Sending it with the
// HTML lets the first frame paint without another round trip to GitHub Pages.
const pageStyles={
  name:'portfolio-inline-page-styles',
  apply:'build',
  transformIndexHtml:{
    order:'post',
    handler(html,{bundle}){
      return html.replace(/<link rel="stylesheet"[^>]* href="\.\/(assets\/[^"]+\.css)"[^>]*>/g,(tag,file)=>{
        const asset=bundle?.[file];
        if(asset?.type!=='asset'||typeof asset.source!=='string')return tag;
        // Vite emits local image URLs relative to the CSS file in assets/.
        // Data URIs and absolute URLs must keep their original resolution.
        const css=asset.source.replace(/url\((['"]?)\.\//g,'url($1./assets/');
        return '<style>'+css+'</style>';
      });
    }
  }
};

export default defineConfig({
  base:'./',
  publicDir:'public-recruit',
  plugins:[pageStyles,{
    name:'portfolio-shared-media-preview',
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        let pathname;
        try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{return next();}
        if(!/^\/(art|media|licenses)\//.test(pathname)&&pathname!=='/mark.svg')return next();
        const local=path.resolve(root,'public-recruit','.'+pathname);
        if(fs.existsSync(local))return next();
        res.writeHead(302,{Location:'https://chengzy0424.github.io/czy'+pathname});res.end();
      });
    }
  }],
  build:{
    outDir:'release-lab',target:'es2022',
    rollupOptions:{
      input:{main:path.join(root,'index.html'),exhibition:path.join(root,'exhibition.html')},
      output:{manualChunks:{three:['three']}}
    }
  }
});
