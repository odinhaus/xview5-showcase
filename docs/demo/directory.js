import { Observable, ObservableCollection, compile, mount, transaction } from '../lib/xview5.min.js';

const host = document.getElementById('xvd-directory');
const model = new Observable({ records: new ObservableCollection() });
const records = model.records;
const plan = compile('<div class="xvd-record" x-repeat="{records}" data-id="{id}"><span class="xvd-record-id">{id}</span><span class="xvd-record-name">{name}</span><span class="xvd-record-status">{status}</span></div>');
const buttons = [...document.querySelectorAll('.xview-demo button[data-action]')];
const sizeSelect = document.getElementById('xvd-size');
const output = id => document.getElementById(id);
const status = output('xvd-status');
let view = null, nextId = 1, busy = false, revision = 0;
const newRecord = () => {
  const id = String(nextId++).padStart(5,'0');
  return new Observable({ id, name: 'Sample record ' + id, status: 'Ready' });
};
const rows = () => [...host.querySelectorAll('.xvd-record')];
function controls() {
  for (const button of buttons) {
    const action = button.dataset.action;
    button.disabled = busy || (action !== 'populate' && (!view || (records.length === 0 && ['edit','batch','move','remove','clear'].includes(action)))) || (action === 'move' && records.length < 2);
  }
  sizeSelect.disabled = busy;
}
function verify(prior, checkSurvivors) {
  const displayed = rows(), expected = [...records];
  if (displayed.length !== expected.length) throw new Error('Rendered row count differs from collection length.');
  let retained = 0;
  for (let i = 0; i < expected.length; i++) {
    const node = displayed[i], record = expected[i];
    if (node.dataset.id !== record.id || node.querySelector('.xvd-record-id').textContent !== record.id || node.querySelector('.xvd-record-name').textContent !== record.name || node.querySelector('.xvd-record-status').textContent !== record.status) throw new Error('Displayed values or row ordering differ from the model.');
    if (checkSurvivors && prior.has(record.id)) {
      if (prior.get(record.id) !== node) throw new Error('A surviving row lost its DOM identity.');
      retained++;
    }
  }
  if (view.errors.length) throw new Error('View reported a binding error.');
  return retained;
}
async function run(action) {
  if (busy) return;
  busy = true; controls(); status.className='xvd-status'; status.textContent='Applying operation…';
  try {
    const prior = new Map(rows().map(node => [node.dataset.id,node]));
    const start = performance.now();
    switch (action) {
      case 'populate':
        nextId=1; revision=0;
        records.reset(Array.from({length:Number(sizeSelect.value)},newRecord));
        if (!view) view=mount(host,plan,model);
        break;
      case 'edit': records.at(Math.floor(records.length/2)).name='Edited record '+(++revision); break;
      case 'batch':
        transaction(()=>{for(let i=0;i<records.length;i+=10){const r=records.at(i);r.status=r.status==='Ready'?'Updated':'Ready';}});
        break;
      case 'move': records.move(0,records.length-1); break;
      case 'insert': records.splice(Math.floor(records.length/2),0,newRecord()); break;
      case 'remove': records.splice(Math.floor(records.length/2),1); break;
      case 'clear': records.clear(); break;
      case 'dispose': view.dispose(); view=null; break;
      default: throw new Error('Unknown operation.');
    }
    if (view) await view.flush();
    const ms = performance.now()-start;
    if (view) {
      const check = !['populate','clear'].includes(action);
      const preserved = verify(prior,check);
      const expectedSurvivors = check ? [...records].filter(record=>prior.has(record.id)).length : 0;
      if (preserved !== expectedSurvivors) throw new Error('DOM identity verification incomplete.');
      output('xvd-row-count').textContent=records.length.toLocaleString();
      output('xvd-identity').textContent=check?preserved.toLocaleString()+' verified':'Not applicable';
      status.textContent=check?'Verified row count, values, order and surviving DOM references.':'Verified row count, values and order.';
    } else {
      const subscriptions=model.listenerCount+records.listenerCount+[...records].reduce((sum,r)=>sum+r.listenerCount,0);
      if (host.childNodes.length || subscriptions) throw new Error('View disposal left a row or a subscription behind.');
      output('xvd-row-count').textContent='0'; output('xvd-identity').textContent='Released';
      status.textContent='Verified empty mount root and released model/collection/row subscriptions. Populate to mount again.';
    }
    output('xvd-timing').textContent=ms.toFixed(3)+' ms';
  } catch(error) {
    status.className='xvd-status error'; status.textContent='Verification failed: '+error.message; output('xvd-identity').textContent='Failed';console.error(error);
  } finally { busy=false; controls(); }
}
for(const button of buttons)button.addEventListener('click',()=>run(button.dataset.action));
await run('populate');
