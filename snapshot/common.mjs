import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const {keccak_256}=await import(process.cwd()+'/dapp/vendor/tacit-deps.min.js')
const H=b=>'0x'+Buffer.from(keccak_256(b)).toString('hex'), hash=x=>H(Buffer.from(x.replace(/^0x/,''),'hex'))
const dir=fileURLToPath(new URL('.',import.meta.url)),read=f=>JSON.parse(fs.readFileSync(f))
const p=read('contracts/starfish/programs/pins.json'),a=read('contracts/starfish/script/create3.json')
const b='0x196b6d4', expected='0xfc96402378574e78a8834c2046635106a2e1bf6cbfdc51ada0c44c895a31e46d'
const contracts={TacitBlocksV2:'VERIFIER_COUNT disabled dropping dropAt successor GOVERNANCE FORCE_DELAY frozen height SPEND_VK HASHER EMPTY_NOTE_ROOT TURNS CHAIN',ZirenBlockVerifier:'SHRINK SHRINK_CODEHASH',SP1BlockVerifier:'SP1 PROGRAM_VKEY SP1_CODEHASH SP1_VERIFIER_HASH',SP1VerifierPraxis:'VERIFIER_HASH',ZirenShrinkVerifier:'kernelCount',TacitV2Hasher:''}
const req={},word=i=>i.toString(16).padStart(64,'0')
for(const [role,keys] of Object.entries(contracts)){
 const to=a[role].address
 req[role]=['eth_getCode',to,b]
 for(const k of keys.split(' ').filter(Boolean))req[k]=['eth_call',{to,data:H(Buffer.from(k+'()')).slice(0,10)},b]
}
for(const [role,name,n] of [['TacitBlocksV2','verifierAt',2],['ZirenShrinkVerifier','kernels',36]])for(let i=0;i<n;i++){
 req[name+i]=['eth_call',{to:a[role].address,data:H(Buffer.from(name+'(uint256)')).slice(0,10)+word(i)},b]
 if(name==='kernels')req['kernelCode'+i]=['eth_getCode',a['ZirenKernel'+String(i).padStart(2,'0')].address,b]
}

export function validate({chainId,block,after,finalized}) {
 assert.equal(chainId,'0x1')
 for(const h of [block,after]){
  assert.equal(h.number,b)
  assert.equal(h.hash,expected)
  assert.equal(h.timestamp,'0x6b24a257')
 }
 assert.match(finalized.hash,/^0x[0-9a-f]{64}$/)
 assert.match(finalized.number,/^0x[0-9a-f]+$/)
 assert(BigInt(finalized.number)>=BigInt(b),'finalized head behind snapshot')
 if(finalized.number===b)assert.equal(finalized.hash,expected)
}
export {req,b,expected,contracts,dir,read,p,a,hash,H}
