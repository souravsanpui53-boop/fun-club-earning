import { 
  collection, 
  addDoc, 
  serverTimestamp, 
  updateDoc, 
  doc 
} from 'firebase/firestore';
import { db } from './firebase';

export interface WhatsAppLog {
  id?: string;
  to: string;
  name: string;
  studentId: string;
  message: string;
  status: 'pending' | 'sent' | 'failed';
  response?: any;
  error?: string;
  createdAt: any;
}

export const sendWhatsAppWelcome = async (phone: string, name: string, studentId: string): Promise<boolean> => {
  const WHATSAPP_TOKEN = import.meta.env.VITE_WA_TOKEN;
  const PHONE_NUMBER_ID = import.meta.env.VITE_WA_PHONE_ID;

  // Clean phone number: remove any non-numeric characters
  const cleanPhone = phone.replace(/\D/g, '');
  // Default to Indian country code if not present, though student store usually has it
  const fullPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;

  const message = `🎉 Fun Club Earning Community তে আপনাকে স্বাগতম! 🎉

প্রিয় ${name} ❤️ অভিনন্দন! আপনার Sign Up সফল হয়েছে! ✅

🆔 আপনার Student ID: ${studentId}
📱 WhatsApp: ${phone}

এখানে আপনি শিখবেন, আর্ন করবেন, আর নিজের স্বপ্ন পূরণ করবেন!

💪 মনে রাখবেন: আপনার আজকের ছোট একটি পদক্ষেপ, কাল আপনার বড় সাফল্য হতে পারে!

আপনার যাত্রা শুভ হোক! - Team Fun Club 💙
বিশ্বাস, শিক্ষা ও আর্নিং এর সঠিক ঠিকানা`;

  let docRef;
  try {
    // For testing without API - save to Firestore
    docRef = await addDoc(collection(db, "whatsapp_logs"), {
      to: phone,
      name,
      studentId,
      message,
      status: "pending",
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    console.error("Error logging WhatsApp message:", e);
    return false;
  }

  // If Token available, send via WhatsApp Cloud API
  if (WHATSAPP_TOKEN && PHONE_NUMBER_ID) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: fullPhone,
            type: "text",
            text: { body: message },
          }),
        }
      );
      const data = await res.json();
      
      if (res.ok) {
        await updateDoc(docRef, { status: "sent", response: data });
        return true;
      } else {
        await updateDoc(docRef, { status: "failed", response: data, error: data.error?.message || "API Error" });
        return false;
      }
    } catch (e: any) {
      await updateDoc(docRef, { status: "failed", error: e.message });
      return false;
    }
  }
  
  // Fallback: generate wa.me link for manual send
  console.log(`Manual Link: https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`);
  return true;
};

