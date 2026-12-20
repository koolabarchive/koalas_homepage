const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT='/home/user/koalas_homepage/_toss-ref/v2';
async function load(p){await p.goto('https://toss.im',{waitUntil:'networkidle',timeout:60000}).catch(e=>console.log('goto',e.message));
 await p.evaluate(()=>document.fonts.ready).catch(()=>{});await sleep(1500);}
async function shot(p,f,opts={}){await p.screenshot({path:OUT+'/'+f,type:'jpeg',quality:70,...opts});}
// mount lazy content
async function warm(p){const H=await p.evaluate(()=>document.documentElement.scrollHeight);
 for(let y=0;y<H;y+=800){await p.evaluate(y=>scrollTo(0,y),y);await sleep(60);} await p.evaluate(()=>scrollTo(0,0));await sleep(1200);}
module.exports={sleep,OUT,load,shot,warm};
