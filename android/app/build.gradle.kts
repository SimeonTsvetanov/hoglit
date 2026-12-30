// Builds the Android app: a thin shell around the pages that `vite build --mode android` has written.
// How to build it and what each number means: android/README.md.
plugins {
    id("com.android.application")
}

/** The pages of the app, as Vite leaves them. The build stops when they are missing. */
val builtPages = rootProject.layout.projectDirectory.dir("dist")

/** Rises with every build of GitHub, because Android refuses to put an older number over a newer one. */
val buildNumber = providers.environmentVariable("GITHUB_RUN_NUMBER").map(String::toInt).orElse(1)

android {
    namespace = "com.hoglit.app"
    compileSdk = 37
    defaultConfig {
        // The name of the app for Android and for the store. It can never change once the store knows it.
        applicationId = "com.hoglit.app"
        minSdk = 26 // Capacitor 9 asks for it: Android 8
        targetSdk = 37
        versionCode = buildNumber.get()
        versionName = "0.${buildNumber.get()}"
    }
    buildTypes {
        // For the checks on the emulator: only this one lets a computer look into its pages.
        debug {
            applicationIdSuffix = ".debug"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
        // The one that people try before there is a store. It is the release with another name and a key that is worth
        // nothing, so it can stand beside the app from the store and is never taken for it.
        create("trial") {
            initWith(getByName("release"))
            applicationIdSuffix = ".trial"
            versionNameSuffix = "-trial"
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += "release"
        }
    }
    buildFeatures {
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
    lint {
        warningsAsErrors = true
        // Whether a newer version exists is for Dependabot to say; the build must not turn red overnight by itself.
        disable += setOf("AndroidGradlePluginVersion", "GradleDependency", "NewerVersionAvailable")
    }
}

// The libraries that are in the app, each with its version, in gradle.lockfile: app/build/licence-texts.ts reads there whose
// licences the app has to show. The build stops when they are others.
configurations.matching { it.name == "releaseRuntimeClasspath" }.configureEach {
    resolutionStrategy.activateDependencyLocking()
}

dependencies {
    implementation(project(":capacitor-android"))
    // The same versions as in Capacitor's own build file.
    implementation("androidx.activity:activity:1.13.0")
    implementation("androidx.appcompat:appcompat:1.8.0")
    // The list of recordings for Android Auto, which wants it in this shape.
    implementation("androidx.media:media:1.8.0")
    // Signing in with a Google account of the phone. The second one is for phones before Android 14.
    implementation("androidx.credentials:credentials:1.6.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.6.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.2.0")
}

/** Puts the pages where Capacitor looks for them: in the folder `public` of the assets. */
abstract class PackPages : DefaultTask() {
    @get:InputDirectory
    abstract val pages: DirectoryProperty

    @get:OutputDirectory
    abstract val assets: DirectoryProperty

    @get:Inject
    abstract val files: FileSystemOperations

    @TaskAction
    fun pack() {
        files.sync {
            from(pages) { into("public") }
            into(assets)
        }
    }
}

androidComponents.onVariants { variant ->
    val packPages = tasks.register<PackPages>("pack${variant.name.replaceFirstChar(Char::uppercase)}Pages") {
        pages = builtPages
    }
    variant.sources.assets?.addGeneratedSourceDirectory(packPages, PackPages::assets)
}
