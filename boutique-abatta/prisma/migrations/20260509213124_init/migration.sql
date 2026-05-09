-- CreateTable
CREATE TABLE "Utilisateur" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "motDePasse" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'VENDEUR',
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "JournalAction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "utilisateurId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "JournalAction_utilisateurId_fkey" FOREIGN KEY ("utilisateurId") REFERENCES "Utilisateur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Categorie" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "icone" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Produit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "reference" TEXT,
    "categorieId" INTEGER NOT NULL,
    "fournisseurId" INTEGER,
    "unite" TEXT NOT NULL DEFAULT 'PIECE',
    "prixAchat" REAL NOT NULL,
    "prixVente" REAL NOT NULL,
    "stockActuel" REAL NOT NULL DEFAULT 0,
    "seuilAlerte" REAL NOT NULL DEFAULT 5,
    "stockMaximal" REAL,
    "description" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Produit_categorieId_fkey" FOREIGN KEY ("categorieId") REFERENCES "Categorie" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Produit_fournisseurId_fkey" FOREIGN KEY ("fournisseurId") REFERENCES "Fournisseur" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Fournisseur" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL,
    "telephone" TEXT,
    "email" TEXT,
    "adresse" TEXT,
    "contact" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Vente" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "vendeurId" INTEGER NOT NULL,
    "modePaiement" TEXT NOT NULL DEFAULT 'ESPECES',
    "statut" TEXT NOT NULL DEFAULT 'VALIDEE',
    "montantTotal" REAL NOT NULL,
    "montantRecu" REAL,
    "monnaie" REAL,
    "nomClient" TEXT,
    "telephoneClient" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Vente_vendeurId_fkey" FOREIGN KEY ("vendeurId") REFERENCES "Utilisateur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LigneVente" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "venteId" INTEGER NOT NULL,
    "produitId" INTEGER NOT NULL,
    "quantite" REAL NOT NULL,
    "prixUnitaire" REAL NOT NULL,
    "prixAchat" REAL NOT NULL,
    "sousTotal" REAL NOT NULL,
    CONSTRAINT "LigneVente_venteId_fkey" FOREIGN KEY ("venteId") REFERENCES "Vente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LigneVente_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Approvisionnement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "fournisseurId" INTEGER NOT NULL,
    "gerantId" INTEGER NOT NULL,
    "montantTotal" REAL NOT NULL,
    "notes" TEXT,
    "dateAppro" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Approvisionnement_fournisseurId_fkey" FOREIGN KEY ("fournisseurId") REFERENCES "Fournisseur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Approvisionnement_gerantId_fkey" FOREIGN KEY ("gerantId") REFERENCES "Utilisateur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LigneApprovisionnement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "approId" INTEGER NOT NULL,
    "produitId" INTEGER NOT NULL,
    "quantite" REAL NOT NULL,
    "prixUnitaire" REAL NOT NULL,
    "sousTotal" REAL NOT NULL,
    CONSTRAINT "LigneApprovisionnement_approId_fkey" FOREIGN KEY ("approId") REFERENCES "Approvisionnement" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LigneApprovisionnement_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MouvementStock" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "produitId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "quantite" REAL NOT NULL,
    "stockAvant" REAL NOT NULL,
    "stockApres" REAL NOT NULL,
    "reference" TEXT,
    "venteId" INTEGER,
    "approId" INTEGER,
    "inventaireId" INTEGER,
    "motif" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MouvementStock_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MouvementStock_venteId_fkey" FOREIGN KEY ("venteId") REFERENCES "Vente" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MouvementStock_approId_fkey" FOREIGN KEY ("approId") REFERENCES "Approvisionnement" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MouvementStock_inventaireId_fkey" FOREIGN KEY ("inventaireId") REFERENCES "Inventaire" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Depense" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "montant" REAL NOT NULL,
    "description" TEXT,
    "gerantId" INTEGER NOT NULL,
    "dateDepense" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Depense_gerantId_fkey" FOREIGN KEY ("gerantId") REFERENCES "Utilisateur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Inventaire" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "reference" TEXT NOT NULL,
    "gerantId" INTEGER NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'EN_COURS',
    "notes" TEXT,
    "dateDebut" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateFin" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Inventaire_gerantId_fkey" FOREIGN KEY ("gerantId") REFERENCES "Utilisateur" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LigneInventaire" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "inventaireId" INTEGER NOT NULL,
    "produitId" INTEGER NOT NULL,
    "stockTheorique" REAL NOT NULL,
    "stockReel" REAL NOT NULL DEFAULT 0,
    "ecart" REAL NOT NULL DEFAULT 0,
    "motifEcart" TEXT,
    CONSTRAINT "LigneInventaire_inventaireId_fkey" FOREIGN KEY ("inventaireId") REFERENCES "Inventaire" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LigneInventaire_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Boutique" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nom" TEXT NOT NULL DEFAULT 'Ma Boutique',
    "adresse" TEXT,
    "telephone" TEXT,
    "devise" TEXT NOT NULL DEFAULT 'FCFA',
    "logo" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_email_key" ON "Utilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Categorie_nom_key" ON "Categorie"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "Produit_reference_key" ON "Produit"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Vente_reference_key" ON "Vente"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Approvisionnement_reference_key" ON "Approvisionnement"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Inventaire_reference_key" ON "Inventaire"("reference");
