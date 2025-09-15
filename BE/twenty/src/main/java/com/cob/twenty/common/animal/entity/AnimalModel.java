package com.cob.twenty.common.animal.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "animal_models")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AnimalModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name; // e.g., "lion", "tiger"
    private String glbFilePath; // Path to the GLB file on the server
    // Add other relevant fields like description, etc.
}
