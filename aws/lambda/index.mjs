import {S3Client,GetObjectCommand,PutObjectCommand} from "@aws-sdk/client-s3";
import {createArchiveHandler} from "./aggregate.mjs";
if(!process.env.ARCHIVE_BUCKET)throw new Error("ARCHIVE_BUCKET is required");
const s3=new S3Client({region:"us-east-1"});
export const handler=createArchiveHandler({
  allowedBucket:process.env.ARCHIVE_BUCKET,
  async read(bucket,key){
    const object=await s3.send(new GetObjectCommand({Bucket:bucket,Key:key}));
    if(object.ContentLength>16384)throw new Error("Archive too large");
    return JSON.parse(await object.Body.transformToString());
  },
  async write(bucket,key,value){
    try{
      await s3.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:JSON.stringify(value),
        ContentType:"application/json",IfNoneMatch:"*",ServerSideEncryption:"AES256"}));
      return true;
    }catch(error){
      if(error?.$metadata?.httpStatusCode===412||error?.name==="PreconditionFailed")return false;
      throw error;
    }
  }
});
