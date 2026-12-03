import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js"
import { z } from "zod"
import { fromBase64, sha256Hex, toBase64, utf8 } from "./encoding.ts"

const ED25519 = { name: "Ed25519" } as const
const PKCS8_SEED_PREFIX = Uint8Array.from([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
])
const HALF_SEED_BYTES = 32
const SEED_BYTES = 2 * HALF_SEED_BYTES
const ED25519_PUBLIC_BYTES = 32
const PUBLIC_KEY_BYTES = ED25519_PUBLIC_BYTES + 1952
const ED25519_SIGNATURE_BYTES = 64
const SIGNATURE_BYTES = ED25519_SIGNATURE_BYTES + 3309

export const signatureEnvelope = z.object({ key: z.string(), sig: z.string() })
export type SignatureEnvelope = z.infer<typeof signatureEnvelope>

export interface SigningKey {
  id: string
  publicKey: string
  sign(payload: Uint8Array<ArrayBuffer>): Promise<string>
}

function joined(first: Uint8Array, second: Uint8Array) {
  const bytes = new Uint8Array(first.length + second.length)
  bytes.set(first)
  bytes.set(second, first.length)
  return bytes
}

export async function keyIdOf(publicKey: string) {
  return (await sha256Hex(fromBase64(publicKey))).slice(0, 16)
}

/** A key from its 64-byte seed: an Ed25519 seed, then an ML-DSA-65 seed. Every signature needs both halves. */
export async function importSigningKey(seed: string): Promise<SigningKey> {
  const bytes = fromBase64(seed)
  if (bytes.length !== SEED_BYTES)
    throw new Error("A signing key is 64 bytes: an Ed25519 seed and an ML-DSA-65 seed")
  const ed25519 = await crypto.subtle.importKey(
    "pkcs8",
    joined(PKCS8_SEED_PREFIX, bytes.subarray(0, HALF_SEED_BYTES)),
    ED25519,
    true,
    ["sign"],
  )
  const jwk = (await crypto.subtle.exportKey("jwk", ed25519)) as JsonWebKey
  const mlDsa = ml_dsa65.keygen(bytes.subarray(HALF_SEED_BYTES))
  const publicKey = toBase64(joined(fromBase64Url(jwk.x!), mlDsa.publicKey))
  return {
    id: await keyIdOf(publicKey),
    publicKey,
    sign: async (payload) =>
      toBase64(
        joined(
          new Uint8Array(await crypto.subtle.sign(ED25519, ed25519, payload)),
          ml_dsa65.sign(payload, mlDsa.secretKey),
        ),
      ),
  }
}

export function generateSigningSeed() {
  return toBase64(crypto.getRandomValues(new Uint8Array(SEED_BYTES)))
}

const ed25519Keys = new Map<string, Promise<CryptoKey>>()

function ed25519KeyFor(publicKey: string, bytes: Uint8Array<ArrayBuffer>) {
  let key = ed25519Keys.get(publicKey)
  if (!key) {
    key = crypto.subtle.importKey("raw", bytes, ED25519, false, ["verify"])
    ed25519Keys.set(publicKey, key)
  }
  return key
}

/** Whether both the Ed25519 and the ML-DSA-65 half of `signature` are `publicKey`'s over `payload`. */
export async function verifySignature(
  publicKey: string,
  payload: Uint8Array<ArrayBuffer>,
  signature: string,
) {
  const key = fromBase64(publicKey)
  const bytes = fromBase64(signature)
  if (key.length !== PUBLIC_KEY_BYTES || bytes.length !== SIGNATURE_BYTES) return false
  const ed25519 = await crypto.subtle.verify(
    ED25519,
    await ed25519KeyFor(publicKey, key.slice(0, ED25519_PUBLIC_BYTES)),
    bytes.slice(0, ED25519_SIGNATURE_BYTES),
    payload,
  )
  return (
    ed25519 &&
    ml_dsa65.verify(bytes.subarray(ED25519_SIGNATURE_BYTES), payload, key.subarray(ED25519_PUBLIC_BYTES))
  )
}

export async function signDocument(key: SigningKey, document: unknown) {
  const body = JSON.stringify(document)
  const envelope: SignatureEnvelope = { key: key.id, sig: await key.sign(utf8(body)) }
  return { body, signature: JSON.stringify(envelope) }
}

export async function verifyDocument(keys: Map<string, string>, body: string, envelope: SignatureEnvelope) {
  const publicKey = keys.get(envelope.key)
  return publicKey !== undefined && verifySignature(publicKey, utf8(body), envelope.sig)
}

function fromBase64Url(encoded: string) {
  return fromBase64(
    encoded
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(Math.ceil(encoded.length / 4) * 4, "="),
  )
}
