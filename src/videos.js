// 판매용: 인터넷 영상과 인물 목록이 없다
const flat = s => (s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
module.exports = { flat, personOf: () => null };
