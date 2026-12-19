import {S3Client,PutObjectCommand} from "@aws-sdk/client-s3";

export const archiveKey=id=>"matches/"+id+".json";
export function createS3Archive({bucket,client=new S3Client({region:"us-east-1"})}){
  if(!bucket)throw new Error("Archive bucket required");
  return async payload=>{
    try{
      await client.send(new PutObjectCommand({
        Bucket:bucket,Key:archiveKey(payload.matchId),
        Body:JSON.stringify(payload),ContentType:"application/json",
        IfNoneMatch:"*",ServerSideEncryption:"AES256"
      }));
    }catch(error){
      // Stable keys + conditional write make retries idempotent.
      if(error?.$metadata?.httpStatusCode!==412&&error?.name!=="PreconditionFailed")throw error;
    }
  };
}

export function startArchiveWorker(db,upload,{intervalMs=5000,log=console}={}){
  let busy=false,closed=false;
  async function poll(){
    if(busy||closed||!db||!upload)return;
    busy=true;
    try{
      const {rows}=await db.query("SELECT match_id,payload,attempts FROM sb_match_archive_outbox WHERE sent_at IS NULL AND next_attempt_at<=now() ORDER BY next_attempt_at LIMIT 10");
      for(const row of rows){
        try{
          await upload(row.payload);
          await db.query("UPDATE sb_match_archive_outbox SET sent_at=now() WHERE match_id=$1 AND sent_at IS NULL",[row.match_id]);
          log.info(JSON.stringify({event:"match_archived",matchId:row.match_id}));
        }catch{
          const seconds=Math.min(3600,5*2**Math.min(row.attempts,10));
          await db.query("UPDATE sb_match_archive_outbox SET attempts=attempts+1,next_attempt_at=now()+($2::int * interval '1 second') WHERE match_id=$1 AND sent_at IS NULL",[row.match_id,seconds]);
          log.error(JSON.stringify({event:"match_archive_retry",matchId:row.match_id}));
        }
      }
    }catch{log.error(JSON.stringify({event:"archive_worker_error"}));}
    finally{busy=false;}
  }
  const timer=setInterval(poll,intervalMs);timer.unref?.();
  return {poll,close(){closed=true;clearInterval(timer);}};
}
