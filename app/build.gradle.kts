import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.io.FileOutputStream
import java.security.SecureRandom
import java.util.zip.Deflater
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

plugins {
    id("com.android.application")
}

/* ---------- رمزگذاری دارایی‌های وب (AES-256-GCM) ---------- */

val sealKeyHex = "11386d007b672a42357f037612493c60472e700b63560d1f69413a1d740f4310"
val sealSource = file("src/main/seal")
val sealTarget = file("src/main/assets/seal.bin")

fun hexToBytes(hex: String): ByteArray {
    val out = ByteArray(hex.length / 2)
    for (i in out.indices) {
        out[i] = ((Character.digit(hex[i * 2], 16) shl 4) + Character.digit(hex[i * 2 + 1], 16)).toByte()
    }
    return out
}

val sealAssets = tasks.register("sealAssets") {
    inputs.dir(sealSource)
    outputs.file(sealTarget)

    doLast {
        if (!sealSource.exists()) {
            println("[seal] no source dir, skip")
            return@doLast
        }

        val files = sealSource.walkTopDown().filter { it.isFile }.sortedBy { it.invariantSeparatorsPath }.toList()
        if (files.isEmpty()) {
            println("[seal] no files, skip")
            return@doLast
        }

        val plain = ByteArrayOutputStream()
        val dout = DataOutputStream(plain)

        for (f in files) {
            val rel = f.relativeTo(sealSource).invariantSeparatorsPath
            val raw = f.readBytes()

            val deflater = Deflater(9, true)
            deflater.setInput(raw)
            deflater.finish()
            val comp = ByteArrayOutputStream()
            val buf = ByteArray(16384)
            while (!deflater.finished()) {
                val n = deflater.deflate(buf)
                if (n > 0) comp.write(buf, 0, n)
            }
            deflater.end()

            val c = comp.toByteArray()
            dout.writeUTF(rel)
            dout.writeInt(c.size)
            dout.write(c)
        }
        dout.flush()

        val key = hexToBytes(sealKeyHex)
        val nonce = ByteArray(12)
        SecureRandom().nextBytes(nonce)

        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(
            Cipher.ENCRYPT_MODE,
            SecretKeySpec(key, "AES"),
            GCMParameterSpec(128, nonce)
        )
        val enc = cipher.doFinal(plain.toByteArray())

        sealTarget.parentFile.mkdirs()
        val out = FileOutputStream(sealTarget)
        out.write("MYCS1".toByteArray(Charsets.US_ASCII))
        out.write(nonce)
        out.write(enc)
        out.close()

        println("[seal] sealed ${files.size} files -> ${sealTarget.length()} bytes")
    }
}

/* اجرای رمزگذاری پیش از بسته‌بندی دارایی‌ها */
tasks.named("preBuild") { dependsOn(sealAssets) }
tasks.matching { it.name.startsWith("merge") && it.name.endsWith("Assets") }.configureEach {
    dependsOn(sealAssets)
}

android {
    namespace = "ir.aqsat.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "ir.aqsat.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 3
        versionName = "1.3"
    }

    signingConfigs {
        create("myc") {
            storeFile = file("myc.jks")
            storePassword = "MyC2026KAM"
            keyAlias = "myc"
            keyPassword = "MyC2026KAM"
        }
    }

    androidResources {
        noCompress += listOf("gz", "bin")
    }

    buildTypes {
        getByName("debug") {
            signingConfig = signingConfigs.getByName("myc")
            isMinifyEnabled = true
            isShrinkResources = true
            isDebuggable = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
        getByName("release") {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("myc")
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(files("libs/core-3.5.3.jar"))
    implementation("com.google.mlkit:barcode-scanning:17.2.0")
    implementation("androidx.core:core:1.13.1")
    implementation("androidx.webkit:webkit:1.11.0")
}
