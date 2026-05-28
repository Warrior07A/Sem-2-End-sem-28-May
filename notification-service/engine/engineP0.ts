import { log } from "node:console";
import { createClient } from "redis";
import { Resend } from 'resend';
import { mp } from "./redisCache";

const resend = new Resend('re_Gyc5orV2_6uXnGLm2duLJxNWGcWfbcdUP');
//wallet onramp;
export async function listenToQueue0 (){
    const client = await createClient().connect();
    while(true){
        let response0 = await client.brPop("P0queue" , 0);
        if (!response0) continue;

        let data = JSON.parse(response0?.element);
        let retry = 3;
        let success;
        let sent ;
        while(!success && retry > 0){
            sent = await resend.emails.send({
                from: 'onboarding@resend.dev',
                to: "akshscdatmittalofficial2@gmail.com",
                subject: 'Hello World',
                html: data.data
            }); 
            retry--;
            console.log("Retrying......");
            success = !sent.error
        }
        if (success){
            mp[data.msg_id] = true;
            console.log("wallet mail sent  ");
        }
        else console.log("mail failed to sent after 3 attempts");
        console.log(sent);
    }
}

