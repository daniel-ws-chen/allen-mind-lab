// First authenticated feature action creates only a small, independent selection table.
const TABLE_SQL = "CREATE TABLE IF NOT EXISTS lounge_featured (note_id TEXT PRIMARY KEY NOT NULL REFERENCES lounge_notes(id) ON DELETE CASCADE, slot INTEGER NOT NULL UNIQUE CHECK(slot IN (1,2)))";
const TRIGGER_SQL = "CREATE TRIGGER IF NOT EXISTS lounge_featured_unpublish AFTER UPDATE OF status ON lounge_notes WHEN NEW.status <> 'approved' BEGIN DELETE FROM lounge_featured WHERE note_id=NEW.id; END";
export async function hasFeatured(db){
 return !!(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='lounge_featured'").first());
}
export async function setFeatured(db,id,selected){
 if(!selected && !await hasFeatured(db))return false;
 if(selected){
  const rows=await db.batch([db.prepare(TABLE_SQL),db.prepare(TRIGGER_SQL),db.prepare(
   "INSERT OR IGNORE INTO lounge_featured(note_id,slot) SELECT id,CASE WHEN NOT EXISTS(SELECT 1 FROM lounge_featured WHERE slot=1) THEN 1 ELSE 2 END FROM lounge_notes WHERE id=? AND status='approved' AND (SELECT COUNT(*) FROM lounge_featured)<2"
  ).bind(id)]);
  return rows[2].meta?.changes===1;
 }
 const r=await db.prepare("DELETE FROM lounge_featured WHERE note_id=? AND EXISTS(SELECT 1 FROM lounge_notes WHERE id=? AND status='approved')").bind(id,id).run();
 return r.meta?.changes===1;
}
export async function readBoard(db,offset){
 const cols="n.id,n.nickname,n.message,n.color,n.planet,n.created_at";
 const plain="SELECT "+cols+" FROM lounge_notes n WHERE n.status='approved'";
 const order=" ORDER BY n.created_at DESC,n.id DESC LIMIT 7 OFFSET ?";
 let featured=[],rows;
 if(await hasFeatured(db)){
  const r=await db.batch([
   db.prepare("SELECT "+cols+" FROM lounge_featured f JOIN lounge_notes n ON n.id=f.note_id WHERE n.status='approved' ORDER BY f.slot LIMIT 2"),
   db.prepare(plain+" AND NOT EXISTS(SELECT 1 FROM lounge_featured f WHERE f.note_id=n.id)"+order).bind(offset)
  ]);
  featured=r[0].results; rows=r[1].results;
 }else{
  rows=(await db.prepare(plain+order).bind(offset).all()).results;
 }
 return {featured,notes:rows.slice(0,6),more:rows.length>6};
}
export async function readModeration(db,status,offset){
 const use=await hasFeatured(db);
 const cols="n.id,n.nickname,n.message,n.color,n.planet,n.created_at,n.status";
 const sql="SELECT "+cols+(use?", CASE WHEN f.note_id IS NOT NULL AND n.status='approved' THEN 1 ELSE 0 END AS featured FROM lounge_notes n LEFT JOIN lounge_featured f ON f.note_id=n.id":", 0 AS featured FROM lounge_notes n")+" WHERE n.status=? ORDER BY featured DESC,n.created_at DESC,n.id DESC LIMIT 51 OFFSET ?";
 const stmt=db.prepare(sql).bind(status,offset);
 let rows,featuredCount=0;
 if(use){
  const r=await db.batch([stmt,db.prepare("SELECT COUNT(*) AS total FROM lounge_featured f JOIN lounge_notes n ON n.id=f.note_id WHERE n.status='approved'")]);
  rows=r[0].results;featuredCount=r[1].results[0].total;
 }else rows=(await stmt.all()).results;
 return {notes:rows.slice(0,50),more:rows.length>50,featuredCount};
}
