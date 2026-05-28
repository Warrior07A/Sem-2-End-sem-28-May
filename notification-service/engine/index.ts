import { createClient } from "redis";
import { prisma } from "../../backend/db";
import { renderTemplate } from "../template/templateindex";
import { mp } from "./redisCache";
import { listenToQueue1 } from "./engineP1";
import { listenToQueue2 } from "./engineP2";
import { listenToQueue0 } from "./engineP0";


listenToQueue0();
listenToQueue1();
listenToQueue2();

const client = await createClient().connect();

async function fetchdata (userId : number){
    let userdata , walletdata;
    return [userdata , walletdata] = await Promise.all([
        prisma.user.findFirst({
            where:{
                id : userId
            }
        }) ,
        prisma.wallet.findFirst({
        where : {
            userId : userId
        }
    })])
}

while(true){
    let response = await client.brPop("queue1" , 0);
    if (!response) continue;
    let data = JSON.parse(response?.element);
    let {id , user , template , service , priority} = data;
    // console.log("id is " , id);

    let [userdata , walletdata] = await fetchdata(data.userId);
    
    // console.log("userdata is " , userdata);
    // console.log("walletedata is " , walletdata);
    
    if (template == "signup-success"){
        const textHtml = await renderTemplate({
            template: "signup-success",
            variables: { username: userdata?.email},
        });
        let payload = {
            msg_id : id,
            data : textHtml,
            email : userdata?.email
        }
        client.lPush("P1queue" , JSON.stringify(payload));
        mp[id] = false;
        
    }
    else if (template == "wallet-onramp-success"){
        const textHtml = await renderTemplate({
            template: "wallet-onramp-success",
            variables: { username: userdata?.email ,amount :walletdata?.balance },
        });
        let payload = {
            msg_id : id,
            data : textHtml,
            email : userdata?.email
        }
        console.log(payload);
        console.log("sending wallet to queue0");
        client.lPush("P0queue" , JSON.stringify(payload));
        mp[id] = false;

    }
    else{
        const textHtml = await renderTemplate({
            template: "marketing-email",
            variables: { title : data.subject , username : userdata?.email , message : data.message },
        });
        let payload = {
            msg_id : id,
            data : textHtml,
             email : userdata?.email
        }
        client.lPush("P2queue" , JSON.stringify(payload));
        mp[id] = false;
    }
}