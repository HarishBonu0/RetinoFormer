import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://tswavozhyxyjzolmfkba.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Nt5HBUrBSiFDy4KwbOwZow_asYvqmA3';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Sign in using email and password
 */
export async function signInWithEmail(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

/**
 * Sign up a new user with metadata (full name, role, preferred language)
 */
export async function signUpWithEmail(email, password, { fullName = '', role = 'patient', preferredLanguage = 'en' } = {}) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: role,
        preferred_language: preferredLanguage,
      },
    },
  });
  if (error) throw error;
  return data;
}

/**
 * Sign in with Google OAuth
 */
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data;
}

/**
 * Sign out current session
 */
export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/**
 * Convert base64 data URL to a Blob
 */
function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Upload a fundus scan image or heatmap overlay to Supabase Storage.
 * Gracefully falls back to storing the data URL directly if bucket storage is unavailable.
 */
export async function uploadRetinalImage(userId, imageInput, prefix = 'scan') {
  if (!imageInput) return null;

  try {
    let fileBody = imageInput;
    let extension = 'png';

    if (typeof imageInput === 'string' && imageInput.startsWith('data:')) {
      fileBody = dataURLtoBlob(imageInput);
      if (imageInput.includes('image/jpeg')) extension = 'jpg';
    }

    const timestamp = Date.now();
    const filePath = `${userId}/${prefix}_${timestamp}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('retina-scans')
      .upload(filePath, fileBody, {
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) {
      console.warn('Storage bucket upload notice (falling back to direct URI):', uploadError.message);
      return typeof imageInput === 'string' ? imageInput : null;
    }

    const { data: publicData } = supabase.storage
      .from('retina-scans')
      .getPublicUrl(filePath);

    return publicData?.publicUrl || null;
  } catch (err) {
    console.warn('Image upload fallback active:', err.message);
    return typeof imageInput === 'string' ? imageInput : null;
  }
}

/**
 * Save an analyzed retinal scan into the `scans` table
 */
export async function saveRetinalScan({
  userId,
  eyeSide = 'OD',
  predictedGrade = 0,
  gradeLabel = 'No DR',
  confidence = 0.9,
  darkSpotsTotal = 0,
  microaneurysmsCount = 0,
  hemorrhagesCount = 0,
  exudatesCount = 0,
  macularThreat = 'Preserved Foveal Zone',
  nextOrganAtRisk = 'Kidneys',
  originalImageUrl = null,
  heatmapImageUrl = null,
  lesionOverlayUrl = null,
  clinicalExplanation = '',
}) {
  if (!userId) {
    throw new Error('User authentication is required to save scan records.');
  }

  const { data, error } = await supabase
    .from('scans')
    .insert([
      {
        user_id: userId,
        eye_side: eyeSide,
        predicted_grade: predictedGrade,
        grade_label: gradeLabel,
        confidence: confidence,
        dark_spots_total: darkSpotsTotal,
        microaneurysms_count: microaneurysmsCount,
        hemorrhages_count: hemorrhagesCount,
        exudates_count: exudatesCount,
        macular_threat: macularThreat,
        next_organ_at_risk: nextOrganAtRisk,
        original_image_url: originalImageUrl,
        heatmap_image_url: heatmapImageUrl,
        lesion_overlay_url: lesionOverlayUrl,
        clinical_explanation: clinicalExplanation,
      },
    ])
    .select();

  if (error) throw error;
  return data?.[0];
}

/**
 * Fetch patient scan history ordered by timestamp descending
 */
export async function fetchUserScans(userId, eyeSide = null) {
  if (!userId) return [];

  let query = supabase
    .from('scans')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (eyeSide && (eyeSide === 'OD' || eyeSide === 'OS')) {
    query = query.eq('eye_side', eyeSide);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Failed to fetch scans:', error.message);
    return [];
  }
  return data || [];
}

/**
 * Fetch a single scan by ID
 */
export async function fetchUserScanById(scanId) {
  const { data, error } = await supabase
    .from('scans')
    .select('*')
    .eq('id', scanId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch user profile
 */
export async function fetchUserProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.warn('Profile fetch note:', error.message);
    return null;
  }
  return data;
}

/**
 * Update user clinical details
 */
export async function updateUserProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select();

  if (error) throw error;
  return data?.[0];
}

