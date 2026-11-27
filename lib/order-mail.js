import 'server-only';
import nodemailer from 'nodemailer';
export async function sendReceipt(email,reference,lines,total){
  if(!process.env.RAIA_SMTP_URL || !process.env.RAIA_MAIL_FROM) throw Error('mail-config');
  const smtp=nodemailer.createTransport(process.env.RAIA_SMTP_URL,{requireTLS:true});
  await smtp.sendMail({from:process.env.RAIA_MAIL_FROM,to:email,subject:'RAIA · Conferma ordine di test '+reference,
    text:['Ordine di test confermato: '+reference,...lines.map(l=>l.quantity+' × '+l.name+' · '+l.finish),
    'Totale simulato IVA inclusa: '+(total/100).toFixed(2)+' EUR','Nessun addebito.'].join('\n')});
}
