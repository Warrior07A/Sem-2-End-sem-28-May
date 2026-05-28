import { createClient } from "redis";


const client = await createClient().connect();

export async function sendToIterator(payload : any){
    const res = await client.lPush("queue1" , JSON.stringify(payload));
    

}