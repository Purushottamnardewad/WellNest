const mongoose = require("mongoose");

const MedicalDocumentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: "FamilyMember", default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    uploaderName: { type: String, required: true },
    name: { type: String, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    // Files are at most 5 MB, well under MongoDB's 16 MB limit for a document.
    // Left out of every query that doesn't ask for it.
    data: { type: Buffer, required: true, select: false },
  },
  { timestamps: true }
);

MedicalDocumentSchema.index({ patientId: 1, familyMemberId: 1, createdAt: -1 });

module.exports = mongoose.model("MedicalDocument", MedicalDocumentSchema);
