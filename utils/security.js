/**
 * 传输安全助手（SKELETON 占位，原 utils/security.js）。
 *
 * 与后端 backend/app/core/security.py 对应。动态密钥 / 签名 / 载荷加解密均为占位实现，
 * 后续接入真实密码学时保持与后端一致的 Header 契约即可，调用方无需改动。
 */
import env from '../config/env.js'

/**
 * 生成每次请求的动态访问密钥（Header: X-Access-Key）。
 * TODO(security): timestamp + nonce + AES/secret 方案，与后端协商后实现。
 */
export function generateAccessKey() {
  return 'DYNAMIC_KEY_PLACEHOLDER'
}

/**
 * 构造请求签名（Header: X-Key-Sign）。
 * TODO(security): HMAC(body + timestamp, accessKey)。
 */
export function buildSign(accessKey, body) {
  return 'SIGNATURE_PLACEHOLDER'
}

/**
 * 加密请求载荷。
 * TODO(security): 使用 env.API_ENCRYPT_ALGO 与后端共享的 AES-GCM。
 */
export function encryptPayload(plain) {
  return plain
}

/**
 * 解密响应载荷。
 * TODO(security): 与后端 decrypt_payload() 对称实现。
 */
export function decryptPayload(cipher) {
  return cipher
}

export default {
  generateAccessKey,
  buildSign,
  encryptPayload,
  decryptPayload,
}
