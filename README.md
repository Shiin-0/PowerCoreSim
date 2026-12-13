# Kinetik Enerji Çekirdeği — Overdrive 2.0

Three.js, özel GLSL shader'lar, GPU parçacıkları ve Web Audio API kullanılarak geliştirilmiş, **sıfır harici varlıklı (zero-asset)** interaktif 3D enerji çekirdeği simülasyonu.

## Özellikler

- **Çift Katmanlı Plazma Çekirdek:** 3D noise tabanlı kaynayan iç plazma ve Fresnel destekli dış enerji kabuğu.
- **Prosedürel Metal Kabuk:** `CanvasTexture` ile üretilen renk, kabartma (`bumpMap`), pürüzlülük (`roughnessMap`) ve dinamik parlayan derz (`emissiveMap`) haritaları.
- **GPU Parçacık Alanı & Kıvılcımlar:** 1600 parçacıklı GPU shader alanı (şarj sırasında merkeze çekilme, Overdrive'da dışa savrulma) ve `InstancedMesh` kıvılcım patlamaları.
- **Holografik Zemin & Çevre:** Yansıtıcı zemin (`Reflector`), kaide etrafında dönen holografik şarj halkaları, şok dalgası shader'ı ve hareketli toz efektli tepe ışık konisi.
- **Prosedürel Ses Motoru:** Web Audio API ile gerçek zamanlı üretilen reaktör uğultusu, şarj yükselmesi, mekanik servo ve şok dalgası sesleri.
- **Sinematik Post-Processing & Kamera:** `UnrealBloomPass`, şok/overdrive anlarında `ChromaticAberration` + `Vignette` ve kamera sarsıntısı.

## Kontroller ve Kısayollar

| Kısayol / Etkileşim | İşlev |
| :--- | :--- |
| **Fare Sürükle / Tekerlek** | Kamerayı döndür / yakınlaştır |
| **Çekirdeğe Tıkla** veya `Space` | Çekirdek kabuğunu aç / kapat |
| **Overdrive Butonu** veya `E` *(Basılı tut)* | Enerji şarj et ve Overdrive başlat |
| `1` – `4` | Enerji temasını değiştir (Buz Mavisi, Altın Kehribar, Kızıl Alarm, Zümrüt Plazma) |
| `M` | Sesi aç / kapat |
| `C` | Sinematik Vitrin Modunu aç / kapat |
| `H` | Gelişmiş Ayarlar (`lil-gui`) panelini aç / kapat |
| `R` | Tüm ayarları sıfırla |

## Teknolojiler

- **Vite** (`^8.4.0`)
- **Three.js** (`^0.187.0`)
- **lil-gui** (`^0.21.0`)
- **GLSL** & **Web Audio API**

## Kurulum ve Çalıştırma

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev

# Production build al
npm run build
```
