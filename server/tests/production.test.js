import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync, writeFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {rootCertificates} from "node:tls";
import {readRuntimeConfig} from "../production.js";

const base = {NODE_ENV: "production", CLIENT_ORIGIN: "https://192.0.2.10",
  DATABASE_URL: "postgresql://app:dummy-password@db.example.test:5432/system_breach",
  AWS_REGION: "us-east-1"};

test("production refuses non-loopback bind; development defaults remain unchanged", () => {
  assert.throws(() => readRuntimeConfig({...base, HOST: "0.0.0.0"}), /loopback/);
  assert.throws(() => readRuntimeConfig({HOST:"0.0.0.0"}), /loopback/);
  const dev = readRuntimeConfig({});
  assert.equal(dev.origin, "http://localhost:5173");
  assert.equal(dev.host, "127.0.0.1");
  assert.equal(dev.dbTls, undefined);
});
test("production refuses missing or noncanonical HTTPS origin", () => {
  for (const origin of ["", "http://192.0.2.10", "https://192.0.2.10/", "https://user@192.0.2.10"]) {
    assert.throws(() => readRuntimeConfig({...base, CLIENT_ORIGIN: origin}), /HTTPS origin/);
  }
});
test("production rejects absent database and conflicting SSL connection parameters", () => {
  for (const url of ["", "postgresql://app:pass@db.example.test/system_breach?sslmode=disable",
    "postgresql://app:pass@db.example.test/system_breach?sslrootcert=other.pem"]) {
    assert.throws(() => readRuntimeConfig({...base, DATABASE_URL:url}), /DATABASE_URL/);
  }
});
test("production requires a CA and rejects malformed bundle", () => {
  assert.throws(() => readRuntimeConfig(base), /RDS_CA_FILE/);
  const dir = mkdtempSync(join(tmpdir(),"sb-tls-"));
  try {
    const path = join(dir,"invalid.pem");
    writeFileSync(path,"not a certificate");
    assert.throws(() => readRuntimeConfig({...base,RDS_CA_FILE:path}), /valid PEM/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test("valid production config enables verified TLS and uses exact host", () => {
  const dir = mkdtempSync(join(tmpdir(),"sb-tls-"));
  try {
    const path = join(dir,"ca.pem");
    writeFileSync(path,rootCertificates[0]);
    const env={...base,RDS_CA_FILE:path};
    const config=readRuntimeConfig(env);
    assert.equal(config.dbTls.rejectUnauthorized,true);
    assert.equal(config.publicHost,"192.0.2.10");
    assert.equal(config.host,"127.0.0.1");
    assert.throws(() => readRuntimeConfig({...env,NODE_TLS_REJECT_UNAUTHORIZED:"0"}), /TLS verification/);
    assert.throws(() => readRuntimeConfig({...env,AWS_REGION:"eu-west-1"}), /us-east-1/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
