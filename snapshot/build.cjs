const fs=require('fs'),solc=require('solc');
const read=p=>fs.readFileSync(p,'utf8');
console.log(solc.version());
const sources={};
for(const f of ['TacitBlocksV2','SP1BlockVerifier','ZirenBlockVerifier','sp1-praxis/SP1VerifierPraxis'])sources[f+'.sol']={content:read('contracts/starfish/src/'+f+'.sol')};
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'prague',metadata:{bytecodeHash:'none',appendCBOR:false},outputSelection:{'*':{'*':['evm.bytecode.object','evm.deployedBytecode.object','evm.deployedBytecode.immutableReferences'],'':['ast']}}}}),{import:p=>({contents:read(p.startsWith('solady/')?__dirname+'/node_modules/solady/src/'+p.slice(7):'contracts/starfish/src/'+p)})}));
console.log(out.errors?.map(e=>e.message).slice(0,3));if(out.errors?.some(e=>e.severity==='error'))throw Error('Compilation failed');
fs.writeFileSync(process.argv[2],JSON.stringify(out),{flag:'wx'});
