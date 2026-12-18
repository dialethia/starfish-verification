import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {req,b,validate} from './common.mjs'
const file=process.argv[2]
assert(file && !fs.existsSync(file),'Supply a new capture filename')
function rpc(host,calls){
 const results=[]
 for(let i=0;i<calls.length;i+=3){
  const data=calls.slice(i,i+3).map(([method,...params],id)=>({jsonrpc:'2.0',id:id+1,method,params}))
  const body=execFileSync('curl',['-q','-fsS','--max-time','10','-H','content-type: application/json','-d',JSON.stringify(data),'https://'+host],{maxBuffer:8000000,encoding:'utf8'})
  const replies=JSON.parse(body)
  if(!Array.isArray(replies))throw Error(replies.error?.message||'batch unavailable')
  for(const q of data){
   const x=replies.find(z=>z.id===q.id)
   if(x?.result==null||x.result==='0x')throw Error(q.method+' '+(x?.error?.message||'missing result'))
   results.push(x.result)
  }
 }
 return results
}
const head=tag=>['eth_getBlockByNumber',tag,false]
const trim=({number,hash,timestamp})=>({number,hash,timestamp})
const captures=[]
for(const host of ['eth.drpc.org','mainnet.gateway.tenderly.co','eth-mainnet.public.blastapi.io','cloudflare-eth.com']){
 let record
 try{
  const [chainId,block,finalized]=rpc(host,[['eth_chainId'],head(b),head('finalized')])
  const values=rpc(host,Object.values(req))
  const [after]=rpc(host,[head(b)])
  record={host,observedAt:new Date(),chainId,block:trim(block),finalized:trim(finalized),after:trim(after),
    results:Object.fromEntries(Object.keys(req).map((k,i)=>[k,values[i]]))}
 }catch(e){console.warn(host,'unavailable:',e.message.slice(0,150));continue}
 validate(record)
 if(captures.length)assert.deepEqual(record.results,captures[0].results,'RPC disagreement')
 captures.push(record)
 console.log(host,record.finalized)
 if(captures.length===2)break
}
assert.equal(captures.length,2,'Need two archive providers. Offline replay remains available.')
fs.writeFileSync(file,JSON.stringify(captures),{flag:'wx'})
