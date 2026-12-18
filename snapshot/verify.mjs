import fs from 'node:fs'
import assert from 'node:assert/strict'
import {req,b,expected,contracts,read,p,a,hash,H,validate} from './common.mjs'
const [input,compiled,output]=process.argv.slice(2)
const captures=read(input),out=read(compiled)
assert.equal(captures.length,2)
assert.equal(new Set(captures.map(c=>c.host)).size,2)
for(const c of captures){
 validate(c)
 assert.deepEqual(Object.keys(c.results).sort(),Object.keys(req).sort())
 for(const [k,val] of Object.entries(c.results))assert.match(val,req[k][0]==='eth_call'?/^0x[0-9a-f]{64}$/:/^0x([0-9a-f]{2})+$/)
}
const v=captures[0].results
assert.deepEqual(v,captures[1].results,'RPC disagreement')
const imm={},build={}
for(const [file,map] of Object.entries(out.contracts))for(const [role,{evm}] of Object.entries(map)){
 if(!p.code[role]||!v[role])continue
 const bin=evm.deployedBytecode,buf=Buffer.from(bin.object,'hex'),live=Buffer.from(v[role].slice(2),'hex')
 const vars=out.sources[file].ast.nodes.find(x=>x.name===role).nodes
 for(const [id,refs] of Object.entries(bin.immutableReferences)){
 const k=vars.find(x=>x.id==id).name
 for(const {start,length} of refs){
 const bytes=live.subarray(start,start+length),val='0x'+bytes.toString('hex')
 if(imm[k])assert.equal(imm[k],val)
 imm[k]=val;bytes.copy(buf,start)
 }}
 build[role]={creation:hash(evm.bytecode.object),runtime:H(live),match:buf.equals(live),pin:hash(evm.bytecode.object)==p.code[role]}
}
console.log(build,imm)
let list=''
for(let i=0;i<36;i++){
 assert.equal(v['kernels'+i].slice(-40),a['ZirenKernel'+String(i).padStart(2,'0')].address.slice(2).toLowerCase())
 list+=v['kernels'+i].slice(2)+hash(v['kernelCode'+i]).slice(2)
}
console.log(hash(list),p.code.ziren_kernels_hash,Number(b))

assert.equal(Object.keys(build).length,4)
for(const x of Object.values(build))assert(x.match&&x.pin)
for(const [k,value] of Object.entries(imm))if(k in v)assert.equal(value,v[k])
for(const [k,role] of Object.entries({verifierAt0:'ZirenBlockVerifier',verifierAt1:'SP1BlockVerifier',SHRINK:'ZirenShrinkVerifier',SP1:'SP1VerifierPraxis',HASHER:'TacitV2Hasher',TURNS:'FixedTurns'}))assert.equal('0x'+v[k].slice(-40),a[role].address.toLowerCase())
assert.equal(imm.V0,v.verifierAt0);assert.equal(imm.V1,v.verifierAt1)
assert.equal('0x'+v.GOVERNANCE.slice(-40),read('contracts/deployments/1.json').engineAdmin.toLowerCase())
for(const [k,n] of Object.entries({VERIFIER_COUNT:2,disabled:0,dropping:0,dropAt:0,successor:0,frozen:0,FORCE_DELAY:3600,kernelCount:36}))assert.equal(Number(v[k]),n)
assert.equal(hash(list),p.code.ziren_kernels_hash)
assert.equal(v.SPEND_VK,p.sp1.relation_id);assert.equal(v.SPEND_VK,p.ziren.relation_id)
assert.equal(v.SHRINK_CODEHASH,p.ziren.entry_codehash);assert.equal(hash(v.ZirenShrinkVerifier),v.SHRINK_CODEHASH)
assert.equal(v.PROGRAM_VKEY,p.sp1.vkey);assert.equal(hash(v.SP1VerifierPraxis),v.SP1_CODEHASH)
assert.equal(v.SP1_VERIFIER_HASH,v.VERIFIER_HASH)
assert.equal(v.EMPTY_NOTE_ROOT,p.exodus.empty_note_root);assert.equal(hash(v.TacitV2Hasher),p.exodus.hasher_codehash)
const summary={chainId:Number(captures[0].chainId),block:Number(b),blockHash:expected,utc:new Date(Number(captures[0].block.timestamp)*1000),providers:captures.map(({results,...meta})=>meta),stateReads:Object.keys(v).length,calls:60,codeReads:42,addresses:Object.fromEntries(Object.keys(contracts).map(k=>[k,a[k].address])),build,immutableWords:imm,readings:Object.fromEntries(Object.entries(v).filter(([k])=>req[k][0]==='eth_call')),kernelHash:hash(list),runtimeHashes:Object.fromEntries(Object.entries(v).filter(([k])=>req[k][0]==='eth_getCode').map(([k,x])=>[k,hash(x)]))}
assert.equal(Object.keys(summary.readings).length,summary.calls)
assert.equal(Object.keys(summary.runtimeHashes).length,summary.codeReads)
fs.writeFileSync(output,JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
console.log('Verified',summary.stateReads,'state reads per provider')
