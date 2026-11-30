import base64, json, sqlite3, time, secrets, html, re, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs
import jwt
ISS='https://oidc.vercel.com/thehole21s-projects'
keys=jwt.PyJWKClient(ISS+'/.well-known/jwks')
states=['Ricevuto','In lavorazione','Pronto','Spedito','Annullato']
dbfile='/var/lib/raia-demo/orders.sqlite'
def db(): return sqlite3.connect(dbfile,timeout=8)
with db() as c:
 c.execute('CREATE TABLE IF NOT EXISTS orders (ref TEXT PRIMARY KEY, fingerprint TEXT, code TEXT UNIQUE, created INTEGER, status TEXT, body TEXT)')
def summary(row):
 code,created,status,body=row
 d=json.loads(body)
 return dict(code=code,date=created,status=status,total=d['gross'],items=[{k:x[k] for k in ('name','type','finish','quantity','amount')} for x in d['lines']])
def euro(c): return ('%.2f'%(c/100)).replace('.',',')+' €'
class Service(BaseHTTPRequestHandler):
 def reply(self,status,obj,typ='application/json'):
  body=(json.dumps(obj) if typ=='application/json' else obj).encode()
  self.send_response(status);self.send_header('Content-Type',typ+'; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
 def do_POST(self):
  size=int(self.headers.get('Content-Length','0'))
  if not 0<size<4100000:return self.reply(413,{})
  if self.server.server_port==7312:
   if self.headers.get('Origin')!='http://127.0.0.1:7312' or self.headers.get('Host')!='127.0.0.1:7312' or self.path!='/status':return self.reply(403,{})
   form=parse_qs(self.rfile.read(size).decode())
   state=form.get('state',[''])[0]
   if state not in states:return self.reply(400,{})
   with db() as c:c.execute('UPDATE orders SET status=? WHERE ref=?',(state,form.get('ref',[''])[0]))
   self.send_response(303);self.send_header('Location','/');self.end_headers();return
  try:
   token=self.headers.get('Authorization','').removeprefix('Bearer ')
   claims=jwt.decode(token,keys.get_signing_key_from_jwt(token).key,algorithms=['RS256'],issuer=ISS,audience='https://vercel.com/thehole21s-projects',options={'require':['exp','sub']})
   if claims['sub']!='owner:thehole21s-projects:project:sito-raia-brand:environment:production':raise ValueError()
  except Exception:return self.reply(403,{})
  d=json.loads(self.rfile.read(size))
  with db() as c:
   if self.path=='/lookup':
    row=c.execute('SELECT code,created,status,body FROM orders WHERE code=?',(d.get('code'),)).fetchone()
    return self.reply(200,summary(row)) if row else self.reply(404,{})
   if self.path!='/save':return self.reply(404,{})
   code='RAIA-'+secrets.token_hex(16).upper()
   c.execute('INSERT OR IGNORE INTO orders VALUES (?,?,?,?,?,?)',(d['reference'],d['hash'],code,int(time.time()),states[0],json.dumps(d)))
   row=c.execute('SELECT fingerprint,code FROM orders WHERE ref=?',(d['reference'],)).fetchone()
   return self.reply(200,{'reference':row[1]}) if row and row[0]==d['hash'] else self.reply(409,{})
 def do_GET(self):
  if self.server.server_port!=7312 or self.headers.get('Host')!='127.0.0.1:7312':return self.reply(404,{})
  asset=re.fullmatch(r'/lavorazione/(RAIA-[A-F0-9]{12})/([0-9]{1,3})/(logo|scheda)',self.path)
  if asset:
   ref,index,kind=asset.groups()
   with db() as c:record=c.execute('SELECT body FROM orders WHERE ref=?',(ref,)).fetchone()
   lines=json.loads(record[0])['lines'] if record else []
   if int(index)>=len(lines):return self.reply(404,{})
   line=lines[int(index)]
   if kind=='scheda':return self.reply(200,{k:v for k,v in line.items() if k!='logoData'})
   if not line.get('logoData'):return self.reply(404,{})
   header,data=line['logoData'].split(',',1);ext=header.split('/')[1].split(';')[0]
   self.send_response(200);self.send_header('Content-Type','application/octet-stream');self.send_header('Content-Disposition','attachment; filename=logo.'+ext);self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(base64.b64decode(data));return
  if self.path!='/':return self.reply(404,{})
  esc=html.escape
  with db() as c:rows=c.execute('SELECT ref,code,created,status,body FROM orders ORDER BY created DESC').fetchall()
  cards=[]
  for ref,code,date,state,body in rows:
   d=json.loads(body)
   lines=''.join('<li>'+esc(str(x['quantity'])+' × '+x['type']+' '+x['name']+' · '+x['variant']+' · '+x['finish']+' '+(x.get('caption') or ''))+' '+('<a href="/lavorazione/'+esc(ref)+'/'+str(i)+'/scheda">Scheda grafica</a>' if x.get('design') else '')+' '+('<a href="/lavorazione/'+esc(ref)+'/'+str(i)+'/logo">Scarica logo</a>' if x.get('logoData') else '')+'</li>' for i,x in enumerate(d['lines']))
   opts=''.join('<option '+('selected' if st==state else '')+'>'+st+'</option>' for st in states)
   cards.append('<article><small>'+time.strftime('%d/%m/%Y %H:%M',time.localtime(date))+' · '+esc(code)+'</small><h2>'+esc(d['customer']['name'])+'</h2>'+esc(d['customer']['email'])+'<ul>'+lines+'</ul><p>Totale IVA inclusa '+euro(d['gross'])+' · Costo merce Makito '+euro(d['cost'])+' · Margine stimato '+euro(round(d['gross']/1.22)-d['cost'])+'</p><form method=post action=/status><input type=hidden name=ref value="'+esc(ref)+'"><select name=state>'+opts+'</select> <button>Aggiorna stato</button></form></article>')
  self.reply(200,'<!doctype html><html lang=it><meta name=viewport content="width=device-width,initial-scale=1"><title>Ordini demo · RAIA</title><style>body{background:#f7f4ef;color:#302726;font:16px system-ui;max-width:980px;margin:5vw auto;padding:16px}h1,h2,small{color:#773644}article{border-top:1px solid #cfc6bf;padding:20px 0}button,select{padding:8px}button{background:#773644;color:white;border:0}</style><h1>Ordini demo.</h1><p>'+str(len(rows))+' ordini · Incasso effettivo 0,00 €</p>'+''.join(cards),'text/html')
 def log_message(self,*args):pass
threading.Thread(target=ThreadingHTTPServer(('127.0.0.1',7312),Service).serve_forever,daemon=True).start()
ThreadingHTTPServer(('127.0.0.1',7311),Service).serve_forever()
