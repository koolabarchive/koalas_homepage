const {chromium,devices}=require('playwright');
async function mctx(b,extra={}){return b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,...extra});}
module.exports={mctx};
