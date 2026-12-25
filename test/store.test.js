const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createStore } = require('../index');

test('pickup checkout is atomic, priced on server and idempotent', async t => {
  const {app,db}=createStore(':memory:');
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close(); db.close()});
  const base='http://127.0.0.1:'+server.address().port;
  const stock=async()=> (await (await fetch(base+'/api/products')).json())[0].stock;
  const order=(items,token=randomUUID())=>fetch(base+'/api/orders',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token,name:'Demo',items})
  });
  const items=[{id:'notebook',qty:2,price:1}];
  assert.equal(await stock(),24);
  assert.equal((await order([...items,{id:'mug',qty:99}])).status,409);
  assert.equal(await stock(),24);
  assert.equal((await order([...items,...items])).status,400);
  const token=randomUUID();
  const first=await order(items,token);
  assert.equal(first.status,201);
  const receipt=await first.json();
  assert.equal(receipt.total,298);
  assert.deepEqual(await (await order(items,token)).json(),receipt);
  assert.equal((await order([{id:'mug',qty:1}],token)).status,409);
  assert.equal(await stock(),22);
});
