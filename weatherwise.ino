#include "DHT.h" 
#define PinCapteur 2   // Pin digital auquel on relie le capteur
#define Type DHT11    // Type de capteur

DHT dht(PinCapteur, Type);
int capteur_lum = 0; // capteur branché sur le port 0
int analog_lum; // valeur analogique envoyé par le capteur

void setup() {
   pinMode(4, INPUT);
  Serial.begin(9600); 
  dht.begin();
} 

void loop(){
  // Capteur Temperature en celsius + Humidité en %
  delay(2500);
  float humidite = dht.readHumidity();
  float temperature = dht.readTemperature();
  Serial.print("Humidité: "); 
  Serial.println(humidite);
  Serial.print("Température:"); 
  Serial.println(temperature);
  // Capteur Luminosité en lumen
  Serial.print("Luminosité:");
   Serial.println(analogRead(A0));

}