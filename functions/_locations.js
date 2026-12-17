export const STATES=["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];
export function businessLocation(b,required=true){
 const state=String(b.store_state||'').trim(),city=String(b.store_city||'').trim().replace(/\s+/g,' ');
 if(!required&&!state&&!city)return{state:'',city:''};
 if(!STATES.includes(state))throw Error('Choose a Nigerian business state or FCT');
 if(city.length<2||city.length>60||!/^[-\p{L}\p{N} .’']+$/u.test(city))throw Error('Enter a valid business city or town (2–60 characters)');
 return{state,city};
}
