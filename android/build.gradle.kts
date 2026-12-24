// The version of the Android build tools. Capacitor's own build file names the same one: move both together.
plugins {
    id("com.android.application") version "9.4.1" apply false
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}
