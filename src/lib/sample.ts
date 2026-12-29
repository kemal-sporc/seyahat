import { applyCostCalculations } from "./cost";
import type { TripPlan, TripRequest } from "./schema";

export const SAMPLE_IZMIT_REQUEST: TripRequest = {
  city: "İzmit",
  days: 3,
  people: 2,
  budget: "orta",
  pace: "normal",
  interests: ["tarih", "yemek", "doga"],
  startDate: "2026-05-15",
  notes: "Sahil yürüyüşü ve yerel lezzetler ağırlıklı olsun.",
};

const rawSamplePlan: TripPlan = {
  city: "İzmit",
  currency: "TRY",
  totalCost: 0,
  days: [
    {
      day: 1,
      area: "İzmit Merkez ve Tarihî Çarşı",
      dayCost: 0,
      stops: [
        {
          time: "09:00",
          durationMin: 60,
          name: "Tarihî Fevziye Çevresinde Kahvaltı",
          category: "yemek",
          description:
            "Simit, İzmit pişmaniyesi eşliğinde çay ve klasik serpme kahvaltı ile güne başlangıç.",
          lat: 40.7654,
          lng: 29.9195,
          cost: 280,
        },
        {
          time: "10:15",
          durationMin: 75,
          name: "İzmit Saat Kulesi ve Kasr-ı Hümayun",
          category: "tarih",
          description:
            "Sultan II. Abdülhamid döneminden kalma saat kulesi ve Osmanlı av köşkü müzesi gezisi.",
          lat: 40.7639,
          lng: 29.9178,
          cost: 60,
        },
        {
          time: "11:45",
          durationMin: 90,
          name: "Kocaeli Arkeoloji ve Etnografya Müzesi",
          category: "sanat",
          description:
            "Tarihî tren garı binalarında Nikomedia dönemine ait eserlerin incelenmesi.",
          lat: 40.7628,
          lng: 29.9212,
          cost: 50,
        },
        {
          time: "13:30",
          durationMin: 75,
          name: "Fethiye Caddesi Esnaf Lokantası",
          category: "yemek",
          description:
            "Ev yemekleri, kuzu tandır ve yöresel tatlılardan oluşan öğle yemeği molası.",
          lat: 40.7662,
          lng: 29.9245,
          cost: 340,
        },
        {
          time: "15:15",
          durationMin: 90,
          name: "İzmit Pişmaniyeciler Çarşısı ve Kapanca Sokak",
          category: "alisveris",
          description:
            "Taze çekilmiş pişmaniye tadımı ve tarihî konakların bulunduğu sokakta yürüyüş.",
          lat: 40.7675,
          lng: 29.9268,
          cost: 200,
        },
      ],
    },
    {
      day: 2,
      area: "Seka Park ve Körfez Sahili",
      dayCost: 0,
      stops: [
        {
          time: "09:30",
          durationMin: 90,
          name: "Seka Kağıt Müzesi",
          category: "sanat",
          description:
            "Türkiye'nin ilk kağıt fabrikasının dönüştürüldüğü endüstri mirası müzesi.",
          lat: 40.7586,
          lng: 29.9041,
          cost: 0,
        },
        {
          time: "11:15",
          durationMin: 75,
          name: "Seka Park Sahil Yürüyüşü",
          category: "doga",
          description:
            "Körfez manzarası eşliğinde çim alanlar, iskele ve bisiklet yollarında keyifli yürüyüş.",
          lat: 40.7571,
          lng: 29.8998,
          cost: 0,
        },
        {
          time: "12:45",
          durationMin: 75,
          name: "Sahil Balık Restoranları",
          category: "yemek",
          description:
            "Marmara Denizi'nden günlük mezgit ve ızgara çeşitleriyle öğle yemeği.",
          lat: 40.7568,
          lng: 29.9082,
          cost: 420,
        },
        {
          time: "14:30",
          durationMin: 90,
          name: "Gayret Gemi Müzesi",
          category: "tarih",
          description:
            "Müze gemi olarak ziyarete açık olan tarihî muhrip güvertesi ve iç bölümlerin gezilmesi.",
          lat: 40.7595,
          lng: 29.9146,
          cost: 70,
        },
        {
          time: "16:30",
          durationMin: 90,
          name: "Marina Kafe ve Gün Batımı",
          category: "eglence",
          description:
            "İzmit Körfezi'nde gün batımı manzaralı kahve ve dinlenme molası.",
          lat: 40.7604,
          lng: 29.9165,
          cost: 160,
        },
      ],
    },
    {
      day: 3,
      area: "Ormanya ve Yuvacık Doğası",
      dayCost: 0,
      stops: [
        {
          time: "09:00",
          durationMin: 120,
          name: "Ormanya Doğal Yaşam Parkı",
          category: "doga",
          description:
            "Orman içi yürüyüş parkurları, Hobbit Evleri ve doğal yaşam alanları gezisi.",
          lat: 40.7136,
          lng: 30.0889,
          cost: 0,
        },
        {
          time: "11:30",
          durationMin: 75,
          name: "Maşukiye Dere Kenarı Kahvaltı & Çay",
          category: "yemek",
          description:
            "Şelale ve dere sesi eşliğinde yöresel kiremitte peynir ve sıcak çay molası.",
          lat: 40.7012,
          lng: 30.1364,
          cost: 290,
        },
        {
          time: "13:15",
          durationMin: 90,
          name: "Yuvacık Barajı Seyir Terası",
          category: "doga",
          description:
            "Vadi ve baraj gölü manzarasına karşı fotoğraf ve temiz hava molası.",
          lat: 40.6685,
          lng: 29.9924,
          cost: 0,
        },
        {
          time: "15:00",
          durationMin: 75,
          name: "Yuvacık Alabalık Tesisleri",
          category: "yemek",
          description:
            "Dere kenarında kiremitte alabalık ve mısır ekmeği ile geç öğle yemeği.",
          lat: 40.6594,
          lng: 29.9851,
          cost: 380,
        },
        {
          time: "16:45",
          durationMin: 60,
          name: "Yöresel Köy Ürünleri Pazarı",
          category: "alisveris",
          description:
            "Kestane balı, ev yapımı reçel ve doğal köy ürünleri alışverişi.",
          lat: 40.6742,
          lng: 29.9968,
          cost: 250,
        },
      ],
    },
  ],
  hotels: [
    {
      name: "Ramada Plaza by Wyndham İzmit",
      stars: 5,
      pricePerNightRange: "3.800 - 4.900 TRY / gece",
      capacityNote: "2 kişi rahat konaklayabilirsiniz",
      budgetFitNote: "Orta-Üst bütçe için ideal",
      area: "Yahyakaptan / Merkez",
      description:
        "Merkezi konumu, spa olanakları ve kahvaltı dahil geniş odalarıyla konforlu konaklama.",
    },
    {
      name: "Wes Hotel İzmit",
      stars: 4,
      pricePerNightRange: "2.400 - 3.200 TRY / gece",
      capacityNote: "2 kişi rahat konaklayabilirsiniz",
      budgetFitNote: "Bütçenize uygun",
      area: "İzmit Merkez / Fethiye",
      description:
        "Tarihî çarşıya ve Saat Kulesi'ne yürüme mesafesinde modern şehir oteli.",
    },
    {
      name: "La Flora House Hotel",
      stars: 3,
      pricePerNightRange: "1.800 - 2.450 TRY / gece",
      capacityNote: "2 kişi rahat konaklayabilirsiniz",
      budgetFitNote: "Ekonomik ve merkezi",
      area: "Körfez / Seka Park Yakını",
      description:
        "Sahil yürüyüş yoluna yakın, samimi atmosferli ve fiyat/performans odaklı butik otel.",
    },
  ],
  historicalGuides: [
    {
      stopName: "İzmit Saat Kulesi ve Kasr-ı Hümayun",
      lat: 40.7639,
      lng: 29.9178,
      builtBy:
        "Sultan II. Abdülhamid'in tahta çıkışının 25. yılı anısına 1902 yılında İzmit Mutasarrıfı Musa Kazım Bey tarafından yaptırılmıştır; mimarı Vedat Tek'tir.",
      civilizations:
        "Bölge tarih boyunca Bitinya, Roma (Nikomedia), Bizans, Selçuklu ve Osmanlı medeniyetlerine ev sahipliği yapmıştır.",
      historicalSignificance:
        "Kasr-ı Hümayun, İstanbul dışında inşa edilen tek Osmanlı saray/av köşküdür; Gazi Mustafa Kemal Atatürk'ün 1923'te ilk basın toplantısını düzenlediği yer olarak Cumhuriyet tarihinde de özel bir öneme sahiptir.",
      legendOrStory:
        "Rivayete göre saat kulesinin taşları Hereke ve Tavşancıl ocaklarından özenle seçilmiş, dört cephesindeki saatler aynı anda İzmit Körfezi'nden gelen gemilere zamanı göstermesi için senkronize edilmiştir.",
    },
    {
      stopName: "Seka Kağıt Müzesi",
      lat: 40.7586,
      lng: 29.9041,
      builtBy:
        "Cumhuriyet'in ilk sanayi hamlelerinden biri olarak 1934'te temeli atılmış, 1936 yılında üretime geçmiştir.",
      civilizations:
        "Erken Cumhuriyet Dönemi endüstri mirası olarak modern Türkiye'nin kültür ve sanayi tarihinde yer alır.",
      historicalSignificance:
        "Türkiye'de yerli kâğıt üretiminin başladığı ilk fabrika olup, günümüzde Avrupa'nın en büyük kâğıt müzelerinden biri olarak ziyaretçilerini ağırlamaktadır.",
      legendOrStory:
        "Fabrikada üretilen ilk kâğıdın 18 Nisan 1936'da çıkmasıyla Türkiye basınında 'kendi kâğıdımızı kendimiz üretiyoruz' manşetleri atılmış, o günün anısı müzedeki ilk bobin sergisinde yaşatılmaktadır.",
    },
    {
      stopName: "Gayret Gemi Müzesi",
      lat: 40.7595,
      lng: 29.9146,
      builtBy:
        "1946 yılında ABD'de inşa edilmiş, 1973'te Türk Deniz Kuvvetleri'ne katılarak TCG Gayret adını almıştır.",
      civilizations:
        "Soğuk Savaş ve Modern Türkiye Denizcilik Tarihi mirası.",
      historicalSignificance:
        "1997 yılında müze gemiye dönüştürülen TCG Gayret, ziyaretçilerin bir savaş gemisinin köprüüstü, makine dairesi ve yaşam alanlarını birebir deneyimlemesini sağlar.",
      legendOrStory:
        "Gemi, görev yılları boyunca Akdeniz ve Karadeniz'de pek çok uluslararası tatbikatta sancak göstermiş, emekli olduktan sonra İzmit halkının talebiyle körfezin kalıcı simgelerinden birine dönüşmüştür.",
    },
  ],
  localFoods: [
    {
      name: "İzmit Pişmaniyesi & Çekme Helva",
      dish: "Taze çekilmiş sade ve kakaolu pişmaniye, saray helvası",
      venue: "İzmit Pişmaniyeciler Çarşısı (Fethiye / Merkez)",
      priceLevel: "120 - 250 TRY / kutu",
      description:
        "Şehrin simgesi haline gelen ince tel tel pişmaniyeyi sıcak ve taze olarak tadabileceğiniz geleneksel çarşı.",
      lat: 40.7675,
      lng: 29.9268,
    },
    {
      name: "Kandıra Yoğurdu & Mancarlı Pide",
      dish: "Kandıra manda yoğurdu, mancarlı pide ve köy kahvaltısı",
      venue: "Tarihî Fevziye Çevresi & Çarşı Lokantaları",
      priceLevel: "250 - 400 TRY / kişi",
      description:
        "Kocaeli mutfağının öne çıkan yabani otlu mancarlı pidesi ve kıvamlı Kandıra yoğurdu eşliğinde doyurucu öğün.",
      lat: 40.7658,
      lng: 29.921,
    },
    {
      name: "Körfez Taze Balık & Izgara",
      dish: "Mevsimine göre mezgit, tekir, lüfer tava ve salata",
      venue: "Seka Park & Marina Sahil Restoranları",
      priceLevel: "400 - 650 TRY / kişi",
      description:
        "Marmara kıyısında deniz havası eşliğinde günlük taze balık çeşitlerini deneyebileceğiniz sahil durakları.",
      lat: 40.7568,
      lng: 29.9082,
    },
  ],
  localTips: [
    "İzmit merkezdeki Saat Kulesi, Kasr-ı Hümayun ve Fethiye Caddesi birbirine yürüme mesafesindedir; toplu taşımaya gerek kalmadan yürüyerek gezebilirsiniz.",
    "Seka Park ve Plajyolu yönüne gitmek için Akçaray tramvay hattını (Kentkart veya temassız kredi kartı ile) hızlı ve ekonomik biçimde kullanabilirsiniz.",
    "Ormanya ve Yuvacık rotası şehir merkezine araçla yaklaşık 25-30 dakika uzaklıktadır; sabah erken saatlerde gitmek otopark ve yürüyüş konforu sağlar.",
    "Seka Kağıt Müzesi ve Gayret Gemi Müzesi için pazartesi günleri kapalı olma durumunu gitmeden önce kontrol edin.",
  ],
};

export const SAMPLE_IZMIT_PLAN: TripPlan = applyCostCalculations(
  rawSamplePlan,
  SAMPLE_IZMIT_REQUEST.people
);
