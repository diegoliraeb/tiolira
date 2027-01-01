import {readRecord} from './store.mjs';

export const KEYCHAIN_ACCESS = 'keychains/pilot.json';
export const KEYCHAIN_IMAGE = 'keychains/click-sanctis-v1.json';

// The pilot is opt-in for a single account. A new registration using the same
// address must not inherit the previous member's access.
export async function hasKeychainAccess(member) {
 const pilot = (await readRecord(KEYCHAIN_ACCESS))?.data;
 return Boolean(pilot?.enabled === true && member?.id && member.id === pilot.memberId &&
  member.email && member.email.trim().toLowerCase() === pilot.email);
}

export async function keychainImage(member) {
 if (!await hasKeychainAccess(member)) {
  throw Object.assign(new Error('Chaveiros em teste privado.'), {status:403});
 }
 const image = (await readRecord(KEYCHAIN_IMAGE))?.data?.webp;
 if (!image) throw Object.assign(new Error('Prévia indisponível.'), {status:503});
 return Buffer.from(image, 'base64');
}
