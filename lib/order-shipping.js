export const shippingFields = [
  {key:'street',label:'Via e numero civico',autocomplete:'address-line1',max:150},
  {key:'postcode',label:'CAP',autocomplete:'postal-code',max:16},
  {key:'city',label:'Città',autocomplete:'address-level2',max:80},
  {key:'country',label:'Paese',autocomplete:'country-name',max:80}
];
export function readShipping(input){
  const address={};
  for(const {key,max} of shippingFields){
    const value=input?.[key];
    if(typeof value!=='string'||!value.trim()||value.length>max)return null;
    address[key]=value.trim();
  }
  if(/^(italia|italy|it)$/i.test(address.country)&&!/^\d{5}$/.test(address.postcode))return null;
  return address;
}
