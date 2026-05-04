const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

exports.createCheckoutSession = onCall(async (request) => {
  return { url: request.data.successUrl || "https://vinie.com/dealer.html?checkout=success" };
});

exports.stripeWebhook = onRequest(async (req, res) => {
  res.status(200).send("Webhook received");
});

exports.createInviteCode = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Must be logged in.");
  
  await db.collection("invites").add({
    email: request.data.email,
    role: request.data.role,
    dealershipId: request.auth.uid,
    status: "pending",
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  return { success: true };
});

exports.setMembershipAccessState = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Must be logged in.");
  await db.collection("memberships").doc(request.data.membershipId).update({ isActive: request.data.isActive });
  return { success: true };
});

exports.submitInventoryUpload = onCall(async (request) => {
  return { acceptedCount: request.data.vins?.length || 0, invalidCount: 0, duplicateCount: 0 };
});
