import express from "express";
import { db } from "./firebase.js";

const app = express();
app.use(express.json());

// --- API Routes ---

// Auth
app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  const usersRef = db.collection("users");
  const snapshot = await usersRef.where("username", "==", username).where("password", "==", password).get();
  
  if (!snapshot.empty) {
    const userDoc = snapshot.docs[0];
    res.json({ id: userDoc.id, ...userDoc.data() });
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

// User Management (Admin only)
app.get("/api/users", async (req, res) => {
  const snapshot = await db.collection("users").get();
  const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  res.json(users);
});

app.post("/api/users", async (req, res) => {
  const { username, password, role } = req.body;
  try {
    const usersRef = db.collection("users");
    const existing = await usersRef.where("username", "==", username).get();
    if (!existing.empty) {
      return res.status(400).json({ error: "Username already exists" });
    }
    const docRef = await usersRef.add({ username, password, role });
    res.json({ id: docRef.id, username, role });
  } catch (err) {
    res.status(500).json({ error: "Failed to create user" });
  }
});

app.delete("/api/users/:id", async (req, res) => {
  await db.collection("users").doc(req.params.id).delete();
  res.json({ success: true });
});

// Teams
app.get("/api/teams", async (req, res) => {
  const teamsSnapshot = await db.collection("teams").get();
  const teams = await Promise.all(teamsSnapshot.docs.map(async (doc) => {
    const teamData = doc.data();
    const membersSnapshot = await db.collection("members").where("team_id", "==", doc.id).get();
    const members = membersSnapshot.docs.map(mDoc => ({ id: mDoc.id, ...mDoc.data() }));
    return { id: doc.id, ...teamData, members };
  }));
  res.json(teams);
});

app.post("/api/teams", async (req, res) => {
  const { name } = req.body;
  const docRef = await db.collection("teams").add({ name });
  res.json({ id: docRef.id, name });
});

app.put("/api/teams/:id", async (req, res) => {
  const { name } = req.body;
  await db.collection("teams").doc(req.params.id).update({ name });
  res.json({ id: req.params.id, name });
});

app.delete("/api/teams/:id", async (req, res) => {
  try {
    const teamId = req.params.id;
    const rangeTeamsSnapshot = await db.collection("range_teams").where("team_id", "==", teamId).limit(1).get();
    if (!rangeTeamsSnapshot.empty) {
      return res.status(400).json({ error: "Cannot delete team: It is assigned to one or more ranges." });
    }
    const membersSnapshot = await db.collection("members").where("team_id", "==", teamId).limit(1).get();
    if (!membersSnapshot.empty) {
      return res.status(400).json({ error: "Cannot delete team: It has registered members. Delete members first." });
    }
    await db.collection("teams").doc(teamId).delete();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: "Internal server error: " + err.message });
  }
});

// Members
app.post("/api/members", async (req, res) => {
  const { team_id, name } = req.body;
  const docRef = await db.collection("members").add({ team_id, name });
  res.json({ id: docRef.id, team_id, name });
});

app.put("/api/members/:id", async (req, res) => {
  const { name } = req.body;
  await db.collection("members").doc(req.params.id).update({ name });
  res.json({ id: req.params.id, name });
});

app.delete("/api/members/:id", async (req, res) => {
  try {
    const memberId = req.params.id;
    const scoresSnapshot = await db.collection("scores").where("member_id", "==", memberId).limit(1).get();
    if (!scoresSnapshot.empty) {
      return res.status(400).json({ error: "Cannot delete member: They have recorded scores in a match." });
    }
    await db.collection("members").doc(memberId).delete();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: "Internal server error: " + err.message });
  }
});

// Matches
app.get("/api/matches", async (req, res) => {
  const snapshot = await db.collection("matches").get();
  const matches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  res.json(matches);
});

app.post("/api/matches", async (req, res) => {
  const { name, date } = req.body;
  const docRef = await db.collection("matches").add({ name, date, isLocked: false });
  res.json({ id: docRef.id, name, date, isLocked: false });
});

app.put("/api/matches/:id/lock", async (req, res) => {
  const { isLocked } = req.body;
  await db.collection("matches").doc(req.params.id).update({ isLocked });
  res.json({ success: true, isLocked });
});

app.put("/api/matches/:id", async (req, res) => {
  const { name, date } = req.body;
  await db.collection("matches").doc(req.params.id).update({ name, date });
  res.json({ id: req.params.id, name, date });
});

app.delete("/api/matches/:id", async (req, res) => {
  try {
    const matchId = req.params.id;
    const rangesSnapshot = await db.collection("ranges").where("match_id", "==", matchId).get();
    
    for (const rangeDoc of rangesSnapshot.docs) {
      const rangeId = rangeDoc.id;
      const scoresSnapshot = await db.collection("scores").where("range_id", "==", rangeId).get();
      const hasScores = scoresSnapshot.docs.some(doc => {
        const s = doc.data();
        return (s.k || 0) > 0 || (s.kk || 0) > 0 || (s.kb || 0) > 0 || (s.kkb || 0) > 0 || (s.kkbb || 0) > 0;
      });
      const perfSnapshot = await db.collection("team_performance").where("range_id", "==", rangeId).get();
      const hasPerf = perfSnapshot.docs.some(doc => (doc.data().total_score || 0) > 0);
      if (hasScores || hasPerf) {
        return res.status(400).json({ error: `Cannot delete match: Range ${rangeDoc.data().range_number} has recorded scores.` });
      }
    }

    const batch = db.batch();
    for (const rangeDoc of rangesSnapshot.docs) {
      const rangeId = rangeDoc.id;
      const sSnap = await db.collection("scores").where("range_id", "==", rangeId).get();
      sSnap.forEach(d => batch.delete(d.ref));
      const pSnap = await db.collection("team_performance").where("range_id", "==", rangeId).get();
      pSnap.forEach(d => batch.delete(d.ref));
      const rtSnap = await db.collection("range_teams").where("range_id", "==", rangeId).get();
      rtSnap.forEach(d => batch.delete(d.ref));
      batch.delete(rangeDoc.ref);
    }
    batch.delete(db.collection("matches").doc(matchId));
    await batch.commit();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: "Internal server error: " + err.message });
  }
});

// Ranges
app.get("/api/matches/:matchId/ranges", async (req, res) => {
  const rangesSnapshot = await db.collection("ranges").where("match_id", "==", req.params.matchId).get();
  const ranges = await Promise.all(rangesSnapshot.docs.map(async (doc) => {
    const rangeData = doc.data();
    const rangeTeamsSnapshot = await db.collection("range_teams").where("range_id", "==", doc.id).get();
    const teams = await Promise.all(rangeTeamsSnapshot.docs.map(async (rtDoc) => {
      const teamId = rtDoc.data().team_id;
      const teamDoc = await db.collection("teams").doc(teamId).get();
      const membersSnapshot = await db.collection("members").where("team_id", "==", teamId).get();
      const members = membersSnapshot.docs.map(mDoc => ({ id: mDoc.id, ...mDoc.data() }));
      return { id: teamDoc.id, ...teamDoc.data(), members };
    }));
    return { id: doc.id, ...rangeData, teams };
  }));
  res.json(ranges);
});

app.post("/api/ranges", async (req, res) => {
  const { match_id, range_number, team_ids } = req.body;
  const batch = db.batch();
  const rangeRef = db.collection("ranges").doc();
  batch.set(rangeRef, { match_id, range_number });
  for (const tId of team_ids) {
    const rtRef = db.collection("range_teams").doc();
    batch.set(rtRef, { range_id: rangeRef.id, team_id: tId });
  }
  await batch.commit();
  res.json({ id: rangeRef.id, match_id, range_number, team_ids });
});

app.put("/api/ranges/:id", async (req, res) => {
  const { team_ids } = req.body;
  const rangeId = req.params.id;
  const batch = db.batch();
  const rtSnapshot = await db.collection("range_teams").where("range_id", "==", rangeId).get();
  rtSnapshot.forEach(doc => batch.delete(doc.ref));
  for (const tId of team_ids) {
    const rtRef = db.collection("range_teams").doc();
    batch.set(rtRef, { range_id: rangeId, team_id: tId });
  }
  await batch.commit();
  res.json({ id: rangeId, team_ids });
});

app.delete("/api/ranges/:id", async (req, res) => {
  try {
    const rangeId = req.params.id;
    const scoresSnapshot = await db.collection("scores").where("range_id", "==", rangeId).get();
    const hasIndividualScores = scoresSnapshot.docs.some(doc => {
      const s = doc.data();
      return (s.k || 0) > 0 || (s.kk || 0) > 0 || (s.kb || 0) > 0 || (s.kkb || 0) > 0 || (s.kkbb || 0) > 0;
    });
    const perfSnapshot = await db.collection("team_performance").where("range_id", "==", rangeId).get();
    const hasTeamScores = perfSnapshot.docs.some(doc => (doc.data().total_score || 0) > 0);
    if (hasIndividualScores || hasTeamScores) {
      return res.status(400).json({ error: "Cannot delete range: It has recorded scores." });
    }
    const batch = db.batch();
    scoresSnapshot.forEach(d => batch.delete(d.ref));
    perfSnapshot.forEach(d => batch.delete(d.ref));
    const rtSnap = await db.collection("range_teams").where("range_id", "==", rangeId).get();
    rtSnap.forEach(d => batch.delete(d.ref));
    batch.delete(db.collection("ranges").doc(rangeId));
    await batch.commit();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: "Internal server error: " + err.message });
  }
});

// Scoring
app.get("/api/ranges/:rangeId/scores", async (req, res) => {
  const scoresSnapshot = await db.collection("scores").where("range_id", "==", req.params.rangeId).get();
  const teamScoresSnapshot = await db.collection("team_performance").where("range_id", "==", req.params.rangeId).get();
  const individual = scoresSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  const team = teamScoresSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  res.json({ individual, team });
});

app.post("/api/scores/individual", async (req, res) => {
  const { range_id, member_id, k, kk, kb, kkb, kkbb } = req.body;
  const rangeDoc = await db.collection("ranges").doc(range_id).get();
  if (rangeDoc.exists) {
    const matchId = rangeDoc.data()?.match_id;
    const matchDoc = await db.collection("matches").doc(matchId).get();
    if (matchDoc.exists && matchDoc.data()?.isLocked) {
      return res.status(403).json({ error: "Cannot update scores: Match is locked." });
    }
  }
  const scoresRef = db.collection("scores");
  const existing = await scoresRef.where("range_id", "==", range_id).where("member_id", "==", member_id).get();
  if (!existing.empty) {
    const docId = existing.docs[0].id;
    await scoresRef.doc(docId).update({ k, kk, kb, kkb, kkbb });
    res.json({ id: docId, range_id, member_id, k, kk, kb, kkb, kkbb });
  } else {
    const docRef = await scoresRef.add({ range_id, member_id, k, kk, kb, kkb, kkbb });
    res.json({ id: docRef.id, range_id, member_id, k, kk, kb, kkb, kkbb });
  }
});

app.post("/api/scores/team", async (req, res) => {
  const { range_id, team_id, total_score } = req.body;
  const rangeDoc = await db.collection("ranges").doc(range_id).get();
  if (rangeDoc.exists) {
    const matchId = rangeDoc.data()?.match_id;
    const matchDoc = await db.collection("matches").doc(matchId).get();
    if (matchDoc.exists && matchDoc.data()?.isLocked) {
      return res.status(403).json({ error: "Cannot update scores: Match is locked." });
    }
  }
  const perfRef = db.collection("team_performance");
  const existing = await perfRef.where("range_id", "==", range_id).where("team_id", "==", team_id).get();
  if (!existing.empty) {
    const docId = existing.docs[0].id;
    await perfRef.doc(docId).update({ total_score });
    res.json({ id: docId, range_id, team_id, total_score });
  } else {
    const docRef = await perfRef.add({ range_id, team_id, total_score });
    res.json({ id: docRef.id, range_id, team_id, total_score });
  }
});

// Stats
app.get("/api/stats/members", async (req, res) => {
  const membersSnapshot = await db.collection("members").get();
  const stats = await Promise.all(membersSnapshot.docs.map(async (mDoc) => {
    const member = mDoc.data();
    const teamDoc = await db.collection("teams").doc(member.team_id).get();
    const scoresSnapshot = await db.collection("scores").where("member_id", "==", mDoc.id).get();
    let total_k = 0, total_kk = 0, total_kb = 0, total_kkb = 0, total_kkbb = 0;
    scoresSnapshot.forEach(doc => {
      const s = doc.data();
      total_k += (s.k || 0);
      total_kk += (s.kk || 0);
      total_kb += (s.kb || 0);
      total_kkb += (s.kkb || 0);
      total_kkbb += (s.kkbb || 0);
    });
    return {
      id: mDoc.id,
      name: member.name,
      team_name: teamDoc.exists ? teamDoc.data()?.name : "Unknown",
      total_k, total_kk, total_kb, total_kkb, total_kkbb
    };
  }));
  res.json(stats);
});

app.get("/api/stats/teams", async (req, res) => {
  const teamsSnapshot = await db.collection("teams").get();
  const stats = await Promise.all(teamsSnapshot.docs.map(async (tDoc) => {
    const team = tDoc.data();
    const perfSnapshot = await db.collection("team_performance").where("team_id", "==", tDoc.id).get();
    let total_points = 0;
    perfSnapshot.forEach(doc => {
      total_points += (doc.data().total_score || 0);
    });
    return { id: tDoc.id, name: team.name, total_points };
  }));
  res.json(stats);
});

export default app;
