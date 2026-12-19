import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
export async function testDatabase(directory){
  const pg=new PGlite(directory);
  await pg.exec(await readFile(new URL("../../auth/schema.sql",import.meta.url),"utf8"));
  const query=async(sql,params)=>{
    const result=await pg.query(sql,params);
    return {...result,rowCount:result.rows.length||result.affectedRows||0};
  };
  // Test-only adapter to the same SQL API used by pg.Pool.
  return {query,connect:async()=>({query,release(){}}),close:()=>pg.close()};
}
