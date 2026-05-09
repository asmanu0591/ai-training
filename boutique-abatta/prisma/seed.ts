import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'path'

const adapter = new PrismaBetterSqlite3({
  url: path.resolve(__dirname, '../dev.db'),
})

const prisma = new PrismaClient({ adapter })

async function main() {
  // Boutique
  await prisma.boutique.upsert({
    where: { id: 1 },
    update: {},
    create: {
      nom: 'Boutique Abatta',
      adresse: 'Abatta, vers BCEAO en bas, Cocody, Abidjan',
      telephone: '+225 07 00 00 00 00',
      devise: 'FCFA',
    },
  })

  // Admin
  const motDePasse = await bcrypt.hash('admin123', 10)
  await prisma.utilisateur.upsert({
    where: { email: 'admin@boutique.ci' },
    update: {},
    create: {
      nom: 'Administrateur',
      email: 'admin@boutique.ci',
      motDePasse,
      role: 'ADMIN',
    },
  })

  // Vendeur de test
  const mdpVendeur = await bcrypt.hash('vendeur123', 10)
  await prisma.utilisateur.upsert({
    where: { email: 'vendeur@boutique.ci' },
    update: {},
    create: {
      nom: 'Jean Kouassi',
      email: 'vendeur@boutique.ci',
      telephone: '+225 07 11 22 33',
      motDePasse: mdpVendeur,
      role: 'VENDEUR',
    },
  })

  // Catégories
  const categories = [
    { nom: 'Céréales & Féculents', icone: '🌾' },
    { nom: 'Huiles & Graisses', icone: '🫙' },
    { nom: 'Sucre & Sel', icone: '🧂' },
    { nom: 'Lait & Produits laitiers', icone: '🥛' },
    { nom: 'Boissons', icone: '🥤' },
    { nom: 'Biscuits & Confiseries', icone: '🍪' },
    { nom: 'Conserves & Boîtes', icone: '🥫' },
    { nom: 'Produits d\'hygiène', icone: '🧴' },
    { nom: 'Produits d\'entretien', icone: '🧹' },
    { nom: 'Recharges téléphoniques', icone: '📱' },
    { nom: 'Produits bébé', icone: '👶' },
    { nom: 'Épices & Condiments', icone: '🌶️' },
    { nom: 'Divers', icone: '📦' },
  ]

  for (const cat of categories) {
    await prisma.categorie.upsert({
      where: { nom: cat.nom },
      update: {},
      create: cat,
    })
  }

  // Fournisseur de démonstration
  await prisma.fournisseur.upsert({
    where: { id: 1 },
    update: {},
    create: {
      nom: 'CDCI (Compagnie de Distribution de Côte d\'Ivoire)',
      telephone: '+225 27 20 00 00 00',
      adresse: 'Zone Industrielle de Yopougon, Abidjan',
      contact: 'Kouamé Brou',
    },
  })

  const cat = await prisma.categorie.findFirst({ where: { nom: 'Céréales & Féculents' } })
  const catHuile = await prisma.categorie.findFirst({ where: { nom: 'Huiles & Graisses' } })
  const catBoisson = await prisma.categorie.findFirst({ where: { nom: 'Boissons' } })
  const catHygiene = await prisma.categorie.findFirst({ where: { nom: 'Produits d\'hygiène' } })

  // Produits de démonstration
  const produits = [
    { nom: 'Riz parfumé 25kg', categorieId: cat!.id, unite: 'CARTON', prixAchat: 12000, prixVente: 14000, stockActuel: 50, seuilAlerte: 10 },
    { nom: 'Riz parfumé 5kg', categorieId: cat!.id, unite: 'SACHET', prixAchat: 2500, prixVente: 3000, stockActuel: 100, seuilAlerte: 20 },
    { nom: 'Riz parfumé 1kg', categorieId: cat!.id, unite: 'SACHET', prixAchat: 550, prixVente: 650, stockActuel: 200, seuilAlerte: 30 },
    { nom: 'Huile Dinor 1L', categorieId: catHuile!.id, unite: 'BOUTEILLE', prixAchat: 1200, prixVente: 1500, stockActuel: 60, seuilAlerte: 10 },
    { nom: 'Huile Dinor 5L', categorieId: catHuile!.id, unite: 'BOUTEILLE', prixAchat: 5500, prixVente: 6500, stockActuel: 30, seuilAlerte: 5 },
    { nom: 'Coca-Cola 50cl', categorieId: catBoisson!.id, unite: 'BOUTEILLE', prixAchat: 350, prixVente: 500, stockActuel: 120, seuilAlerte: 24 },
    { nom: 'Fanta Orange 50cl', categorieId: catBoisson!.id, unite: 'BOUTEILLE', prixAchat: 350, prixVente: 500, stockActuel: 80, seuilAlerte: 24 },
    { nom: 'Eau minérale 1.5L', categorieId: catBoisson!.id, unite: 'BOUTEILLE', prixAchat: 300, prixVente: 400, stockActuel: 100, seuilAlerte: 24 },
    { nom: 'Savon Omo 400g', categorieId: catHygiene!.id, unite: 'PIECE', prixAchat: 800, prixVente: 1000, stockActuel: 40, seuilAlerte: 10 },
    { nom: 'Dentifrice Colgate', categorieId: catHygiene!.id, unite: 'PIECE', prixAchat: 700, prixVente: 900, stockActuel: 25, seuilAlerte: 5 },
  ]

  for (const p of produits) {
    const existing = await prisma.produit.findFirst({ where: { nom: p.nom } })
    if (!existing) {
      await prisma.produit.create({ data: { ...p, fournisseurId: 1 } })
    }
  }

  console.log('✅ Seed terminé avec succès')
  console.log('👤 Admin : admin@boutique.ci / admin123')
  console.log('👤 Vendeur : vendeur@boutique.ci / vendeur123')
}

main()
  .catch((e) => {
    console.error('❌ Erreur seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
