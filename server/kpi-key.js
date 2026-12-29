// The SHA-256 of the key to /kpi.html. The key itself is with the owner and nowhere in here. To change it: node -e "const c=require('crypto'),k=c.randomBytes(32).toString('base64url');console.log(k,c.createHash('sha256').update(k).digest('hex'))"
export const KEY_HASH = 'b2b9b9f8273ddfacc8368e2cf53ad0b8305f8f924b9039848d0c0525d28f94da';
