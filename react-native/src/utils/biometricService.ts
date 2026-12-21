import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricAvailability {
  isAvailable: boolean;
  types: LocalAuthentication.AuthenticationType[];
  labelAr: string;
  labelEn: string;
}

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const hasFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const hasFinger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);

    return {
      isAvailable: hasHardware && isEnrolled,
      types,
      labelAr: hasFace
        ? 'بصمة الوجه (Face ID)'
        : hasFinger
          ? 'بصمة الإصبع'
          : 'قفل الجهاز الحيوي',
      labelEn: hasFace
        ? 'Face ID'
        : hasFinger
          ? 'Fingerprint / Touch ID'
          : 'Biometric Lock',
    };
  } catch {
    return {
      isAvailable: false,
      types: [],
      labelAr: 'قفل الجهاز الحيوي',
      labelEn: 'Biometric Lock',
    };
  }
}

export async function authenticateWithBiometrics(isArabic: boolean): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: isArabic ? 'افتح تطبيق سبّح بالبصمة' : 'Unlock Sabbah with Biometrics',
      cancelLabel: isArabic ? 'إلغاء' : 'Cancel',
      fallbackLabel: isArabic ? 'استخدام رمز الجهاز' : 'Use Passcode',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}
