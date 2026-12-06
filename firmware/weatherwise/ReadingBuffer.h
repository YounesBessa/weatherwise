// Fixed-size ring buffer of readings waiting to be sent to the API. When the API (or the
// WiFi) is unreachable, readings pile up here and are sent later, oldest first. When the
// buffer is full, the oldest reading is dropped to make room for the new one.
#ifndef READINGBUFFER_H
#define READINGBUFFER_H

#include <Arduino.h>

struct StoredReading {
  float temperature;      // degrees Celsius
  float humidity;         // %
  uint16_t lightRaw;      // raw analog value, 0-1023
  unsigned long takenAt;  // millis() when the reading was taken
};

template <uint8_t CAPACITY>
class ReadingBuffer {
public:
  bool isEmpty() const { return count == 0; }
  uint8_t size() const { return count; }

  // Adds a reading. Returns false if the oldest reading had to be dropped.
  bool push(const StoredReading &reading) {
    bool dropped = false;
    if (count == CAPACITY) {
      pop();
      dropped = true;
    }
    items[(head + count) % CAPACITY] = reading;
    count++;
    return !dropped;
  }

  const StoredReading &oldest() const { return items[head]; }

  void pop() {
    if (count == 0) return;
    head = (head + 1) % CAPACITY;
    count--;
  }

private:
  StoredReading items[CAPACITY];
  uint8_t head = 0;
  uint8_t count = 0;
};

#endif
